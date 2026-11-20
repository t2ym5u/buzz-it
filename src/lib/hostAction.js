/**
 * Action suivante de celui qui pilote la partie, selon l'état reçu :
 * la même pour l'écran animateur et pour un joueur qui pilote.
 * @returns {{ label: string, kind: 'start' | 'open' | 'next' } | null}
 */
export function hostAction(state) {
	if (!state) return null;
	if (state.phase === "lobby") {
		return state.players.length > 0 ? { label: "LANCER LA PARTIE", kind: "start" } : null;
	}
	if (state.round.status === "locked") return { label: "OUVRIR LES BUZZERS", kind: "open" };
	if (state.round.status === "done") return { label: "MANCHE SUIVANTE", kind: "next" };
	return null;
}
