/**
 * Langue de l'interface, propre à chaque appareil (pas à la partie) :
 * mémorisée sur l'appareil, sinon déduite du navigateur.
 */
import { MESSAGES } from "./messages.js";

export const LANGS = ["fr", "en"];
const KEY = "buzz:lang";

function initialLang() {
	try {
		const saved = localStorage.getItem(KEY);
		if (LANGS.includes(saved)) return saved;
	} catch {}
	return typeof navigator !== "undefined" && navigator.language?.toLowerCase().startsWith("fr")
		? "fr"
		: "en";
}

export const i18n = $state({ lang: initialLang() });

export function setLang(lang) {
	if (!LANGS.includes(lang)) return;
	i18n.lang = lang;
	document.documentElement.lang = lang;
	try {
		localStorage.setItem(KEY, lang);
	} catch {}
}

/** Texte traduit ; `{x}` est remplacé par params.x. */
export function t(key, params = {}) {
	const text = MESSAGES[i18n.lang][key] ?? MESSAGES.fr[key] ?? key;
	return text.replace(/\{(\w+)\}/g, (_, name) => String(params[name] ?? ""));
}

/** Millisecondes en secondes, trois décimales, au format de la langue. */
export function seconds(ms) {
	return new Intl.NumberFormat(i18n.lang, {
		minimumFractionDigits: 3,
		maximumFractionDigits: 3,
	}).format(ms / 1000);
}

const enOrdinal = new Intl.PluralRules("en", { type: "ordinal" });
const EN_SUFFIX = { one: "st", two: "nd", few: "rd", other: "th" };

/** Rang ordinal : 2ᵉ, 3ᵉ… ou 2nd, 3rd… */
export function ordinal(n) {
	if (i18n.lang === "fr") return n === 1 ? "1ᵉʳ" : `${n}ᵉ`;
	return `${n}${EN_SUFFIX[enOrdinal.select(n)]}`.toUpperCase();
}
