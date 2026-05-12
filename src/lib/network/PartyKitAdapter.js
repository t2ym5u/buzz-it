/**
 * PartyKitAdapter — Stub pour migration future
 *
 * Pour activer :
 *   1. npm create partykit@latest
 *   2. Implémenter le serveur dans party/index.ts
 *   3. npx partykit deploy
 *   4. Remplacer PARTYKIT_HOST ci-dessous
 *   5. Dans +page.svelte, remplacer `new WebRTCAdapter()` par `new PartyKitAdapter()`
 */
import NetworkAdapter from "./NetworkAdapter.js";

const PARTYKIT_HOST = "your-project.your-username.partykit.dev";

export default class PartyKitAdapter extends NetworkAdapter {
	constructor() {
		super();
		this._ws = null;
		this._profile = null;
	}

	async create(localProfile) {
		this._profile = localProfile;
		this.isHost = true;
		this.sessionId = this._makeCode();
		await this._connect(localProfile);
		this._emit("ready", { sessionId: this.sessionId });
		return this.sessionId;
	}

	async join(sessionId, localProfile) {
		this._profile = localProfile;
		this.isHost = false;
		this.sessionId = sessionId.toUpperCase();
		await this._connect(localProfile);
		this._emit("ready", { sessionId: this.sessionId });
		return this.sessionId;
	}

	sendBuzz(ts) {
		const payload = { id: this.localId, ...this._profile, ts };
		this._send({ type: "buzz", payload });
		// Émet localement comme WebRTCAdapter pour un feedback immédiat.
		// Le serveur PartyKit doit renvoyer le buzz à tous les participants
		// (y compris l'émetteur) pour que l'arbitrage réseau reste cohérent.
		this._emit("buzz", payload);
	}

	sendReset() {
		if (this.isHost) this._send({ type: "reset", payload: {} });
	}

	sendStart() {
		if (this.isHost) this._send({ type: "start", payload: {} });
	}

	destroy() {
		if (this._ws) {
			this._ws.close();
			this._ws = null;
		}
	}

	async _connect(profile) {
		return new Promise((resolve, reject) => {
			const url = `wss://${PARTYKIT_HOST}/party/${this.sessionId}`;
			this._ws = new WebSocket(url);

			this._ws.onopen = () => {
				this.localId = crypto.randomUUID();
				this._send({
					type: "hello",
					payload: { id: this.localId, ...profile, isHost: this.isHost },
				});
				resolve();
			};

			this._ws.onmessage = ({ data }) => {
				try {
					this._onMessage(JSON.parse(data));
				} catch (_) {}
			};

			this._ws.onerror = () => reject(new Error("PartyKit connexion échouée"));
			this._ws.onclose = () => this._emit("error", { message: "Connexion PartyKit perdue" });

			setTimeout(() => reject(new Error("Timeout")), 8000);
		});
	}

	_onMessage(msg) {
		switch (msg.type) {
			case "peers":
				msg.payload.forEach((p) => {
					this.peers.set(p.id, { name: p.name, color: p.color });
					if (p.id !== this.localId) this._emit("peer-joined", p);
				});
				break;
			case "joined":
				this.peers.set(msg.payload.id, {
					name: msg.payload.name,
					color: msg.payload.color,
				});
				this._emit("peer-joined", msg.payload);
				break;
			case "left":
				this.peers.delete(msg.payload.id);
				this._emit("peer-left", msg.payload);
				break;
			case "buzz":
				this._emit("buzz", msg.payload);
				break;
			case "reset":
				this._emit("reset", {});
				break;
			case "start":
				this._emit("start", {});
				break;
		}
	}

	_send(msg) {
		if (this._ws?.readyState === WebSocket.OPEN) {
			this._ws.send(JSON.stringify(msg));
		}
	}

	_makeCode() {
		const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
		return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join(
			"",
		);
	}
}
