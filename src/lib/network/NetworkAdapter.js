/**
 * NetworkAdapter — Interface abstraite
 *
 * Événements émis via this._emit(event, data) :
 *   - 'peer-joined'   { id, name, color }
 *   - 'peer-left'     { id }
 *   - 'buzz'          { id, name, color, ts }
 *   - 'reset'         {}
 *   - 'start'         {}
 *   - 'error'         { message }
 *   - 'ready'         { sessionId }
 */
export default class NetworkAdapter {
	constructor() {
		this._listeners = {};
		this.localId = null;
		this.sessionId = null;
		this.isHost = false;
		this.peers = new Map(); // id → { name, color }
	}

	async create(localProfile) {
		throw new Error("Not implemented");
	}
	async join(sessionId, localProfile) {
		throw new Error("Not implemented");
	}
	sendBuzz(ts) {
		throw new Error("Not implemented");
	}
	sendReset() {
		throw new Error("Not implemented");
	}
	sendStart() {
		throw new Error("Not implemented");
	}
	destroy() {
		throw new Error("Not implemented");
	}

	on(event, cb) {
		if (!this._listeners[event]) this._listeners[event] = [];
		this._listeners[event].push(cb);
		return () => this.off(event, cb);
	}

	off(event, cb) {
		if (!this._listeners[event]) return;
		this._listeners[event] = this._listeners[event].filter((f) => f !== cb);
	}

	_emit(event, data) {
		(this._listeners[event] || []).forEach((cb) => cb(data));
	}
}
