import { COLORS, sanitizeColor } from "./constants.js";

const KEY = "buzz:profile";

/** Pseudo et couleur mémorisés sur l'appareil. */
export function loadProfile() {
	try {
		const p = JSON.parse(localStorage.getItem(KEY) ?? "null");
		if (p?.name) return { name: String(p.name), color: sanitizeColor(p.color) };
	} catch {}
	return { name: "", color: COLORS[0] };
}

export function saveProfile(profile) {
	try {
		localStorage.setItem(KEY, JSON.stringify(profile));
	} catch {}
}
