/**
 * Worker Cloudflare : sert le site (build/) et héberge une salle par partie.
 *
 * Chaque salle est un Durable Object (BuzzRoom) joignable en WebSocket sur
 * /parties/buzz-room/<CODE>. Elle tient l'état de la partie et l'applique via
 * les règles pures de src/lib/game/rules.js. Protocole : voir docs/PROTOCOL.md.
 */
import { routePartykitRequest, Server } from "partyserver";
import { ROOM_CODE } from "../src/lib/constants.js";
import {
	buzz,
	claimHost,
	createRoom,
	decide,
	joinPlayer,
	nextRound,
	openBuzzers,
	setConnected,
	setTheme,
	snapshot,
	startGame,
} from "../src/lib/game/rules.js";

// Une salle sans activité est effacée au bout de ce délai.
const ROOM_TTL_MS = 24 * 60 * 60 * 1000;

export class BuzzRoom extends Server {
	async onStart() {
		this.room = (await this.ctx.storage.get("room")) ?? createRoom();
	}

	onConnect(conn) {
		if (!ROOM_CODE.test(this.name)) conn.close(4000, "Code invalide");
	}

	async onMessage(conn, raw) {
		let msg;
		try {
			msg = JSON.parse(raw);
		} catch {
			return;
		}
		const now = Date.now();

		if (msg.type === "ping") {
			conn.send(JSON.stringify({ type: "pong", t: msg.t, server: now }));
			return;
		}
		if (msg.type === "hello") {
			await this.hello(conn, msg);
			return;
		}

		const { role, playerId, controls } = conn.state ?? {};
		if (role === "player" && msg.type === "buzz") {
			const { scheduleDecisionAt } = buzz(this.room, playerId, msg.at, now);
			if (scheduleDecisionAt !== null) {
				setTimeout(() => {
					if (decide(this.room, Date.now())) this.changed();
				}, scheduleDecisionAt - now);
			}
		} else if (controls && msg.type === "start") {
			startGame(this.room);
		} else if (controls && msg.type === "open") {
			openBuzzers(this.room, now);
		} else if (controls && msg.type === "next") {
			nextRound(this.room);
		} else if (controls && msg.type === "theme") {
			setTheme(this.room, msg.theme);
		} else {
			return;
		}
		await this.changed();
	}

	/**
	 * `controls` : la connexion pilote la partie (lancer, ouvrir, manche
	 * suivante). C'est le cas de l'écran animateur, et d'un joueur qui a créé
	 * la partie depuis son téléphone (`control: true`) : il prend alors la place
	 * d'animateur avec le même jeton.
	 */
	async hello(conn, { role, token, name, color, control }) {
		if (typeof token !== "string" || token.length < 16 || token.length > 64) {
			return this.reject(conn, "bad-token");
		}
		const controls = role === "host" || control === true;
		if (controls) {
			const res = claimHost(this.room, token);
			if (!res.ok) return this.reject(conn, res.error);
		}
		if (role === "host") {
			conn.setState({ role: "host", controls });
			conn.send(JSON.stringify({ type: "welcome", role: "host" }));
		} else {
			const res = joinPlayer(this.room, { token, name, color }, () => crypto.randomUUID());
			if (!res.ok) return this.reject(conn, res.error);
			conn.setState({ role: "player", playerId: res.player.id, controls });
			conn.send(JSON.stringify({ type: "welcome", role: "player", playerId: res.player.id }));
		}
		await this.changed();
	}

	async onClose(conn) {
		const { role, playerId } = conn.state ?? {};
		if (role === "player" && !this.isOnline(playerId)) setConnected(this.room, playerId, false);
		if (role) await this.changed();
	}

	async onAlarm() {
		await this.ctx.storage.deleteAll();
		this.room = createRoom();
	}

	/** `code` : clé d'erreur traduite par le client (error.<code>). */
	reject(conn, code) {
		conn.send(JSON.stringify({ type: "rejected", code }));
		conn.close(4001, "Refusé");
	}

	isOnline(playerId) {
		for (const c of this.getConnections()) {
			if (c.state?.playerId === playerId) return true;
		}
		return false;
	}

	/** Diffuse l'instantané et sauvegarde la salle. */
	async changed() {
		let hostConnected = false;
		for (const c of this.getConnections()) if (c.state?.controls) hostConnected = true;
		this.broadcast(JSON.stringify({ type: "state", state: snapshot(this.room, hostConnected) }));
		await this.ctx.storage.put("room", this.room);
		await this.ctx.storage.setAlarm(Date.now() + ROOM_TTL_MS);
	}
}

export default {
	async fetch(request, env) {
		return (await routePartykitRequest(request, env)) ?? env.ASSETS.fetch(request);
	},
};
