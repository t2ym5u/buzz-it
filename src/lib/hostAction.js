/**
 * Action suivante de celui qui pilote la partie, selon l'état reçu :
 * la même pour l'écran animateur et pour un joueur qui pilote.
 * @returns {{ kind: 'start' | 'open' | 'next' } | null} libellé : action.<kind>
 */
export function hostAction(state) {
	if (!state) return null;
	if (state.phase === "lobby") {
		return state.players.length > 0 ? { kind: "start" } : null;
	}
	if (state.round.status === "locked") return { kind: "open" };
	if (state.round.status === "done") return { kind: "next" };
	return null;
}
