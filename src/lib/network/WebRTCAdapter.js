/**
 * WebRTCAdapter — Implémentation PeerJS
 *
 * Architecture : étoile (star)
 *   - Le créateur devient host et garde la liste des pairs
 *   - Chaque pair se connecte uniquement au host
 *   - Le host relaie les messages à tous (broadcast)
 *
 * Fix race condition (buzz) :
 *   - Les non-hosts n'émettent PAS localement à l'appui du bouton
 *   - Le host relaie le buzz à TOUS les pairs, y compris l'émetteur
 *   - Résultat : le buzzer voit son résultat via confirmation réseau,
 *     ce qui garantit que le host est le seul arbitre du premier buzz
 */
import Peer from "peerjs";
import NetworkAdapter from "./NetworkAdapter.js";

export default class WebRTCAdapter extends NetworkAdapter {
	constructor() {
		super();
		this._peer = null;
		this._hostConn = null;
		this._peerConns = new Map();
		this._profile = null;
	}

	// ── Créer une session (devient host) ──────────────────────────
	async create(localProfile) {
		this._profile = localProfile;
		this.isHost = true;

		const peerId = await this._initPeer(this._makeHostId());
		this.localId = peerId;
		this.sessionId = this._peerIdToSession(peerId);
		this.peers.set(this.localId, localProfile);

		this._peer.on("connection", (conn) => this._onHostConnection(conn));
		this._emit("ready", { sessionId: this.sessionId });
		return this.sessionId;
	}

	// ── Rejoindre une session ──────────────────────────────────────
	async join(sessionId, localProfile) {
		this._profile = localProfile;
		this.isHost = false;
		this.sessionId = sessionId.toUpperCase();

		const hostPeerId = this._sessionToPeerId(this.sessionId);
		const localPeerId = await this._initPeer();
		this.localId = localPeerId;
		this.peers.set(this.localId, localProfile);

		await this._connectToHost(hostPeerId);
		this._emit("ready", { sessionId: this.sessionId });
		return this.sessionId;
	}

	// ── Actions ────────────────────────────────────────────────────
	sendBuzz(ts) {
		const payload = { id: this.localId, ...this._profile, ts };
		this._send({ type: "buzz", payload });
		// Seul le host émet localement : il est l'arbitre du premier buzz.
		// Les non-hosts attendent la confirmation relayée par le host.
		if (this.isHost) this._emit("buzz", payload);
	}

	sendReset(animatorIndex) {
		if (this.isHost) {
			this._broadcast({ type: "reset", payload: { animatorIndex } });
			this._emit("reset", { animatorIndex });
		} else if (this._hostConn?.open) {
			this._hostConn.send(JSON.stringify({ type: "reset-request", payload: {} }));
		}
	}

	sendStart(animatorQueue = []) {
		if (!this.isHost) return;
		this._broadcast({ type: "start", payload: { animatorQueue } });
		this._emit("start", { animatorQueue });
	}

	destroy() {
		if (this._peer) {
			this._peer.destroy();
			this._peer = null;
		}
		this._peerConns.clear();
		this._hostConn = null;
	}

	// ── Privé : init PeerJS ───────────────────────────────────────
	_initPeer(forcedId = undefined) {
		return new Promise((resolve, reject) => {
			const opts = {
				config: {
					iceServers: [
						{ urls: "stun:stun.l.google.com:19302" },
						{ urls: "stun:stun1.l.google.com:19302" },
					],
				},
			};
			this._peer = forcedId ? new Peer(forcedId, opts) : new Peer(opts);

			this._peer.on("open", (id) => resolve(id));
			this._peer.on("error", (err) => {
				console.error("PeerJS error:", err);
				if (err.type === "unavailable-id") {
					this._peer.destroy();
					this._peer = new Peer(opts);
					this._peer.on("open", (id) => resolve(id));
					this._peer.on("error", (e) => reject(e));
					this._peer.on("connection", (conn) => this.isHost && this._onHostConnection(conn));
				} else {
					this._emit("error", { message: err.message });
				}
			});
			this._peer.on("disconnected", () => {
				setTimeout(() => {
					try {
						this._peer?.reconnect();
					} catch (_) {}
				}, 1500);
			});
		});
	}

	// ── Privé : host — connexions entrantes ───────────────────────
	_onHostConnection(conn) {
		conn.on("open", () => {
			this._peerConns.set(conn.peer, conn);

			const peerList = Array.from(this.peers.entries()).map(([id, p]) => ({
				id,
				...p,
			}));
			conn.send(JSON.stringify({ type: "peers", payload: peerList }));

			conn.on("data", (raw) => {
				try {
					this._onHostReceive(conn.peer, JSON.parse(raw));
				} catch (_) {}
			});

			conn.on("close", () => {
				this._peerConns.delete(conn.peer);
				const profile = this.peers.get(conn.peer);
				this.peers.delete(conn.peer);
				this._broadcast({ type: "left", payload: { id: conn.peer } });
				this._emit("peer-left", { id: conn.peer, ...profile });
			});
		});
	}

	_onHostReceive(fromId, msg) {
		if (msg.type === "hello") {
			const profile = msg.payload;
			this.peers.set(fromId, profile);
			this._broadcast({ type: "joined", payload: { id: fromId, ...profile } }, fromId);
			this._emit("peer-joined", { id: fromId, ...profile });
		} else if (msg.type === "buzz") {
			// Relaie à TOUS les pairs (y compris l'émetteur) pour que le buzzer
			// reçoive la confirmation via le réseau — le host est l'arbitre.
			this._broadcast({ type: "buzz", payload: msg.payload });
			this._emit("buzz", msg.payload);
		} else if (msg.type === "reset-request") {
			this._emit("reset-request", {});
		}
	}

	// ── Privé : peer — connexion vers le host ─────────────────────
	async _connectToHost(hostPeerId) {
		return new Promise((resolve, reject) => {
			this._hostConn = this._peer.connect(hostPeerId, { reliable: true });

			const timeout = setTimeout(() => reject(new Error("Connexion timeout")), 10000);

			this._hostConn.on("open", () => {
				clearTimeout(timeout);
				this._hostConn.send(JSON.stringify({ type: "hello", payload: this._profile }));
				resolve();
			});

			this._hostConn.on("data", (raw) => {
				try {
					this._onPeerReceive(JSON.parse(raw));
				} catch (_) {}
			});

			this._hostConn.on("close", () => {
				this._emit("error", { message: "Connexion au host perdue" });
			});

			this._hostConn.on("error", (err) => {
				clearTimeout(timeout);
				reject(err);
			});
		});
	}

	_onPeerReceive(msg) {
		switch (msg.type) {
			case "peers":
				msg.payload.forEach((p) => {
					if (p.id !== this.localId) {
						this.peers.set(p.id, { name: p.name, color: p.color });
						this._emit("peer-joined", p);
					}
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
			case "start":
				this._emit("start", { animatorQueue: msg.payload.animatorQueue ?? [] });
				break;
			case "buzz":
				this._emit("buzz", msg.payload);
				break;
			case "reset":
				this._emit("reset", { animatorIndex: msg.payload.animatorIndex ?? 0 });
				break;
		}
	}

	// ── Privé : utilitaires ───────────────────────────────────────
	_send(msg) {
		if (this.isHost) {
			this._broadcast(msg);
		} else if (this._hostConn?.open) {
			this._hostConn.send(JSON.stringify(msg));
		}
	}

	_broadcast(msg, excludeId = null) {
		const raw = JSON.stringify(msg);
		this._peerConns.forEach((conn, id) => {
			if (id !== excludeId && conn.open) conn.send(raw);
		});
	}

	_makeHostId() {
		const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
		let code = "";
		for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
		return `buzz-host-${code}`;
	}

	_peerIdToSession(peerId) {
		return peerId.replace("buzz-host-", "");
	}
	_sessionToPeerId(session) {
		return `buzz-host-${session.toUpperCase()}`;
	}
}
