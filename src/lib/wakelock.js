/**
 * Garde l'écran allumé tant que la page est visible. Le navigateur libère le
 * verrou quand la page passe en arrière-plan : on le reprend au retour.
 * @returns {() => void} fonction de libération
 */
export function keepScreenOn() {
	if (!("wakeLock" in navigator)) return () => {};
	let lock = null;
	let stopped = false;

	async function acquire() {
		if (stopped || document.visibilityState !== "visible") return;
		try {
			lock = await navigator.wakeLock.request("screen");
		} catch {}
	}
	document.addEventListener("visibilitychange", acquire);
	acquire();

	return () => {
		stopped = true;
		document.removeEventListener("visibilitychange", acquire);
		lock?.release();
	};
}
