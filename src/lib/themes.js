/**
 * Thèmes visuels. Les couleurs et polices sont dans src/app.css, sous
 * [data-theme="<id>"] ; ici, la liste, les polices à charger et deux
 * couleurs d'aperçu pour le sélecteur de l'animateur.
 *
 * Ce module est importé par le serveur (validation de l'id) : il ne doit
 * toucher au DOM que dans applyTheme().
 */
export const DEFAULT_THEME = "arcade";

export const THEMES = [
	{ id: "arcade", label: "Arcade", preview: ["#0a0a0a", "#f5c400"], fonts: null },
	{
		id: "plateau",
		label: "Plateau télé",
		preview: ["#0b1640", "#ffc531"],
		fonts: "family=Anton&family=Barlow:wght@500;700",
	},
	{
		id: "pop",
		label: "Pop",
		preview: ["#ffe14d", "#ff4f9a"],
		fonts: "family=Fredoka:wght@500;600;700",
	},
	{
		id: "neon",
		label: "Néon",
		preview: ["#05030c", "#ff2bd6"],
		fonts: "family=Bungee&family=Space+Grotesk:wght@500;700",
	},
	{
		id: "bistrot",
		label: "Quiz de bistrot",
		preview: ["#1f2b24", "#f3d27a"],
		fonts: "family=Caveat+Brush&family=Work+Sans:wght@500;600",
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
