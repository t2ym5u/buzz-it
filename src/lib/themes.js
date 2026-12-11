/**
 * Thèmes visuels. Les couleurs et polices sont dans src/app.css, sous
 * [data-theme="<id>"] ; ici, la liste, les polices à charger et deux
 * couleurs d'aperçu pour le sélecteur de l'animateur. Noms : theme.<id>
 * dans src/lib/i18n/messages.js.
 *
 * Ce module est importé par le serveur (validation de l'id) : il ne doit
 * toucher au DOM que dans applyTheme().
 */
export const DEFAULT_THEME = "arcade";

export const THEMES = [
	{ id: "arcade", preview: ["#0a0a0a", "#f5c400"], fonts: null },
	{
		id: "plateau",
		preview: ["#0b1640", "#ffc531"],
		fonts: "family=Anton&family=Barlow:wght@500;700",
	},
	{
		id: "pop",
		preview: ["#ffe14d", "#ff4f9a"],
		fonts: "family=Fredoka:wght@500;600;700",
	},
	{
		id: "neon",
		preview: ["#05030c", "#ff2bd6"],
		fonts: "family=Bungee&family=Space+Grotesk:wght@500;700",
	},
	{
		id: "bistrot",
		preview: ["#1f2b24", "#f3d27a"],
		fonts: "family=Caveat+Brush&family=Work+Sans:wght@500;600",
	},
	{
		id: "sobre",
		preview: ["#ffffff", "#71717a"],
		fonts: "family=Inter:wght@500;700;800",
	},
];

export const isTheme = (id) => THEMES.some((t) => t.id === id);

/** Pose le thème sur <html> et charge ses polices la première fois. */
export function applyTheme(id) {
	const theme = THEMES.find((t) => t.id === id) ?? THEMES[0];
	document.documentElement.dataset.theme = theme.id;
	if (!theme.fonts || document.getElementById(`font-${theme.id}`)) return;
	const link = document.createElement("link");
	link.id = `font-${theme.id}`;
	link.rel = "stylesheet";
	link.href = `https://fonts.googleapis.com/css2?${theme.fonts}&display=swap`;
	document.head.append(link);
}
