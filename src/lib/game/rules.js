/**
 * Règles de la partie — fonctions pures, sans réseau ni horloge.
 *
 * Le serveur (server/index.js) est le seul à appeler ces fonctions : il tient
 * l'état, applique les intentions des clients et diffuse un instantané.
 * Toutes les heures sont en millisecondes, sur l'horloge du serveur.
 *
 * Arbitrage du buzz :
 *   - le client envoie l'heure d'appui estimée sur l'horloge du serveur
 *     (horloge locale + décalage mesuré, voir src/lib/net/clock.js) ;
 *   - le serveur borne cette heure à [maintenant - MAX_LATENCY_MS, maintenant] :
 *     un client ne peut ni buzzer dans le futur ni se faire avantager de plus
 *     de MAX_LATENCY_MS ;
 *   - le gagnant est désigné DECISION_DELAY_MS après le premier buzz reçu.
 *     Comme DECISION_DELAY_MS >= MAX_LATENCY_MS, un buzz reçu après la
 *     décision a forcément une heure plus tardive que celle du gagnant :
 *     la décision ne peut jamais être contredite.
 *
 * Ouverture synchronisée : l'ouverture est fixée OPEN_DELAY_MS dans le futur,
 * et chaque client n'active son bouton qu'à cette heure (horloge du serveur).
 * Un joueur loin du serveur ne voit donc pas les buzzers s'ouvrir après les
 * autres.
 */
import { sanitizeColor } from "../constants.js";
import { DEFAULT_THEME, isTheme } from "../themes.js";

export const MAX_LATENCY_MS = 250;
export const DECISION_DELAY_MS = 250;
export const OPEN_DELAY_MS = 400;
export const MAX_PLAYERS = 50;
export const NAME_MAX_LENGTH = 16;

export function createRoom() {
	return {
		hostToken: null,
		phase: "lobby", // 'lobby' | 'playing'
		theme: DEFAULT_THEME,
		players: [], // { id, token, name, color, connected }
		round: null,
	};
}

function newRound(n) {
	// status : 'locked' (buzzers fermés) | 'open' | 'deciding' | 'done'
	return { n, status: "locked", openedAt: null, decideAt: null, buzzes: [], winnerId: null };
}

/**
 * L'hôte (écran animateur) se déclare. Le premier jeton gagne la place ;
 * le même jeton peut revenir après une déconnexion.
 * @returns {{ ok: boolean, error?: string }}
 */
export function claimHost(room, token) {
	if (room.hostToken && room.hostToken !== token) {
		return { ok: false, error: "Cette partie a déjà un animateur." };
	}
	room.hostToken = token;
	return { ok: true };
}

/**
 * Un joueur rejoint ou revient (même jeton → même joueur, même id).
 * @returns {{ ok: boolean, player?: object, error?: string }}
 */
export function joinPlayer(room, { token, name, color }, makeId) {
	if (!room.hostToken) return { ok: false, error: "Partie introuvable." };

	const cleanName = String(name ?? "")
		.trim()
		.slice(0, NAME_MAX_LENGTH);
	if (!cleanName) return { ok: false, error: "Pseudo manquant." };

	const existing = room.players.find((p) => p.token === token);
	if (existing) {
		existing.name = cleanName;
		existing.color = sanitizeColor(color);
		existing.connected = true;
		return { ok: true, player: existing };
	}
	if (room.players.length >= MAX_PLAYERS) return { ok: false, error: "Partie complète." };

	const player = {
		id: makeId(),
		token,
		name: cleanName,
		color: sanitizeColor(color),
		connected: true,
	};
	room.players.push(player);
	return { ok: true, player };
}

export function setConnected(room, playerId, connected) {
	const p = room.players.find((x) => x.id === playerId);
	if (p) p.connected = connected;
}

/** Le pilote choisit le thème, à tout moment ; un id inconnu est ignoré. */
export function setTheme(room, id) {
	if (isTheme(id)) room.theme = id;
}

/** L'hôte lance la partie : première manche, buzzers fermés. */
export function startGame(room) {
	if (room.phase !== "lobby") return;
	room.phase = "playing";
	room.round = newRound(1);
}

/** L'hôte ouvre les buzzers de la manche en cours. */
export function openBuzzers(room, now) {
	if (room.phase !== "playing" || room.round.status !== "locked") return;
	room.round.status = "open";
	room.round.openedAt = now + OPEN_DELAY_MS;
}

/** L'hôte passe à la manche suivante (buzzers fermés). */
export function nextRound(room) {
	if (room.phase !== "playing") return;
	room.round = newRound(room.round.n + 1);
}

/**
 * Un joueur buzze. `pressedAt` est l'heure d'appui annoncée par le client.
 * @returns {{ scheduleDecisionAt: number | null }} heure à laquelle appeler
 *   decide(), quand ce buzz est le premier de la manche.
 */
export function buzz(room, playerId, pressedAt, now) {
	const round = room.round;
	if (!round || round.status === "locked" || now < round.openedAt)
		return { scheduleDecisionAt: null };
	if (!room.players.some((p) => p.id === playerId)) return { scheduleDecisionAt: null };
	if (round.buzzes.some((b) => b.playerId === playerId)) return { scheduleDecisionAt: null };

	const claimed = Number.isFinite(pressedAt) ? pressedAt : now;
	const at = Math.min(now, Math.max(claimed, now - MAX_LATENCY_MS, round.openedAt));
	round.buzzes.push({ playerId, at });
	round.buzzes.sort((a, b) => a.at - b.at);

	if (round.status === "open") {
		round.status = "deciding";
		round.decideAt = now + DECISION_DELAY_MS;
		return { scheduleDecisionAt: round.decideAt };
	}
	return { scheduleDecisionAt: null };
}

/** Désigne le gagnant. Sans effet si la décision a déjà eu lieu ou n'est pas due. */
export function decide(room, now) {
	const round = room.round;
	if (!round || round.status !== "deciding" || now < round.decideAt) return false;
	round.status = "done";
	round.winnerId = round.buzzes[0]?.playerId ?? null;
	return true;
}

/** Instantané public envoyé aux clients : sans jetons. */
export function snapshot(room, hostConnected) {
	const round = room.round;
	return {
		phase: room.phase,
		theme: room.theme ?? DEFAULT_THEME, // salles sauvegardées avant les thèmes
		hostConnected,
		players: room.players.map(({ id, name, color, connected }) => ({ id, name, color, connected })),
		round: round && {
			n: round.n,
			status: round.status,
			openedAt: round.openedAt,
			winnerId: round.winnerId,
			// L'ordre et les écarts ne sont publiés qu'une fois la décision prise.
			buzzes:
				round.status === "done"
					? round.buzzes.map((b) => ({
							playerId: b.playerId,
							sinceOpen: b.at - round.openedAt,
						}))
					: [],
			buzzedIds: round.buzzes.map((b) => b.playerId),
		},
	};
}
