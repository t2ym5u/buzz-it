/**
 * Connexion à une salle : WebSocket qui se reconnecte, synchronisation
 * d'horloge, et dernier état reçu du serveur (réactif).
 *
 * Le client ne décide rien : il envoie des intentions (buzz, ouvrir, manche
 * suivante) et affiche l'instantané diffusé par le serveur.
 */
import { localNow, ServerClock } from "./clock.js";

const TOKEN_KEY = "buzz:token";
const PING_BURST = 5;
const PING_BURST_GAP_MS = 150;
const PING_INTERVAL_MS = 5000;
const RECONNECT_MAX_MS = 5000;

// crypto.randomUUID n'existe qu'en HTTPS ; getRandomValues marche aussi en
// HTTP simple (essais sur téléphone en wifi local).
const randomToken = () =>
	Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
		b.toString(16).padStart(2, "0"),
	).join("");

/** Jeton propre à l'appareil : permet de retrouver sa place après une coupure. */
function deviceToken() {
	try {
		let token = localStorage.getItem(TOKEN_KEY);
		if (!token) {
			token = randomToken();
			localStorage.setItem(TOKEN_KEY, token);
		}
		return token;
	} catch {
		return randomToken();
	}
}

export class RoomConnection {
	status = $state("connecting"); // 'connecting' | 'online' | 'offline' | 'rejected'
	state = $state(null);
	playerId = $state(null);
	error = $state("");
	clock = new ServerClock();

	#ws = null;
	#closed = false;
	#retryMs = 500;
	#timers = new Set();
	#retryTimer = null;
	#pingTimer = null;

	/**
	 * @param {{ code: string, role: 'host' | 'player', name?: string, color?: string,
	 *   control?: boolean }} opts `control` : un joueur qui pilote aussi la partie
	 */
	constructor({ code, role, name, color, control = false }) {
		this.code = code;
		this.hello = { type: "hello", role, token: deviceToken(), name, color, control };
		document.addEventListener("visibilitychange", this.#onVisible);
		this.#connect();
	}

	get me() {
		return this.state?.players.find((p) => p.id === this.playerId) ?? null;
	}

	/** @param {number} pressedAtLocal heure locale de l'appui (voir localNow) */
	buzz(pressedAtLocal) {
		this.#send({ type: "buzz", at: pressedAtLocal + this.clock.offset });
	}

	start() {
		this.#send({ type: "start" });
	}
	open() {
		this.#send({ type: "open" });
	}
	next() {
		this.#send({ type: "next" });
	}
	setTheme(theme) {
		this.#send({ type: "theme", theme });
	}

	close() {
		this.#closed = true;
		document.removeEventListener("visibilitychange", this.#onVisible);
		for (const t of this.#timers) clearTimeout(t);
		this.#ws?.close();
	}

	#connect() {
		const proto = location.protocol === "https:" ? "wss" : "ws";
		const ws = new WebSocket(`${proto}://${location.host}/parties/buzz-room/${this.code}`);
		this.#ws = ws;
		this.status = "connecting";

		ws.onopen = () => {
			this.#retryMs = 500;
			ws.send(JSON.stringify(this.hello));
			for (let i = 0; i < PING_BURST; i++) this.#later(() => this.#ping(), i * PING_BURST_GAP_MS);
		};
		ws.onmessage = ({ data }) => {
			let msg;
			try {
				msg = JSON.parse(data);
			} catch {
				return;
			}
			this.#onMessage(msg);
		};
		ws.onclose = () => {
			if (this.#ws !== ws) return;
			this.#ws = null;
			if (this.#closed || this.status === "rejected") return;
			this.status = "offline";
			this.#retryTimer = this.#later(() => this.#connect(), this.#retryMs);
			this.#retryMs = Math.min(this.#retryMs * 2, RECONNECT_MAX_MS);
		};
	}

	#onMessage(msg) {
		switch (msg.type) {
			case "welcome":
				this.status = "online";
				this.error = "";
				if (msg.playerId) this.playerId = msg.playerId;
				this.#clear(this.#pingTimer);
				this.#pingTimer = this.#later(() => this.#pingLoop(), PING_INTERVAL_MS);
				break;
			case "state":
				this.state = msg.state;
				break;
			case "pong":
				this.clock.addSample(msg.t, localNow(), msg.server);
				break;
			case "rejected":
				this.status = "rejected";
				this.error = msg.code ?? "unknown"; // code, traduit par la page
				break;
		}
	}

	#ping() {
		this.#send({ type: "ping", t: localNow() });
	}

	#pingLoop() {
		if (this.status !== "online") return;
		this.#ping();
		this.#pingTimer = this.#later(() => this.#pingLoop(), PING_INTERVAL_MS);
	}

	// Au retour d'un écran verrouillé : reconnexion immédiate et nouvelle mesure.
	#onVisible = () => {
		if (document.visibilityState !== "visible" || this.#closed) return;
		if (this.status === "offline") {
			this.#clear(this.#retryTimer);
			this.#connect();
		} else if (this.status === "online") {
			for (let i = 0; i < PING_BURST; i++) this.#later(() => this.#ping(), i * PING_BURST_GAP_MS);
		}
	};

	#later(fn, ms) {
		const t = setTimeout(() => {
			this.#timers.delete(t);
			fn();
		}, ms);
		this.#timers.add(t);
		return t;
	}

	#clear(t) {
		clearTimeout(t);
		this.#timers.delete(t);
	}

	#send(msg) {
		if (this.#ws?.readyState === WebSocket.OPEN) this.#ws.send(JSON.stringify(msg));
	}
}
