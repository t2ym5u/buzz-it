let audioCtx = null;

function getCtx() {
	if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
	return audioCtx;
}

export function playBuzzSound() {
	try {
		const ctx = getCtx();
		const osc = ctx.createOscillator();
		const gain = ctx.createGain();
		osc.connect(gain);
		gain.connect(ctx.destination);
		osc.type = "sawtooth";
		osc.frequency.setValueAtTime(220, ctx.currentTime);
		osc.frequency.exponentialRampToValueAtTime(55, ctx.currentTime + 0.15);
		gain.gain.setValueAtTime(0.4, ctx.currentTime);
		gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
		osc.start(ctx.currentTime);
		osc.stop(ctx.currentTime + 0.2);
	} catch (_) {}
}

export function vibrate() {
	if ("vibrate" in navigator) navigator.vibrate([80, 30, 80]);
}
