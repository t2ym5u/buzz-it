import { describe, expect, it } from "vitest";
import {
	buzz,
	claimHost,
	createRoom,
	DECISION_DELAY_MS,
	decide,
	joinPlayer,
	MAX_LATENCY_MS,
	nextRound,
	OPEN_DELAY_MS,
	openBuzzers,
	setTheme,
	snapshot,
	startGame,
} from "./rules.js";

let nextId = 0;
const makeId = () => `p${++nextId}`;

/** Salle avec un hôte et des joueurs, manche 1 ouverte à t=1000 (+ délai). */
function openRoom(names = ["Alice", "Bob", "Chloé"]) {
	const room = createRoom();
	claimHost(room, "host-token");
	const ids = names.map(
		(name) => joinPlayer(room, { token: `t-${name}`, name, color: "#FF3B30" }, makeId).player.id,
	);
	startGame(room);
	openBuzzers(room, 1000);
	return { room, ids, openedAt: 1000 + OPEN_DELAY_MS };
}

describe("hôte et joueurs", () => {
	it("refuse un second animateur mais accepte le retour du premier", () => {
		const room = createRoom();
		expect(claimHost(room, "a").ok).toBe(true);
		expect(claimHost(room, "b").ok).toBe(false);
		expect(claimHost(room, "a").ok).toBe(true);
	});

	it("refuse un joueur tant qu'aucun animateur n'a créé la partie", () => {
		const room = createRoom();
		expect(joinPlayer(room, { token: "t", name: "Alice" }, makeId).ok).toBe(false);
	});

	it("retrouve le même joueur avec le même jeton", () => {
		const room = createRoom();
		claimHost(room, "h");
		const first = joinPlayer(room, { token: "t", name: "Alice", color: "#FF3B30" }, makeId);
		const again = joinPlayer(room, { token: "t", name: "Alice", color: "#FF3B30" }, makeId);
		expect(again.player.id).toBe(first.player.id);
		expect(room.players).toHaveLength(1);
	});

	it("nettoie le pseudo et la couleur", () => {
		const room = createRoom();
		claimHost(room, "h");
		const { player } = joinPlayer(
			room,
			{ token: "t", name: "  Un pseudo beaucoup trop long  ", color: "red;" },
			makeId,
		);
		expect(player.name).toBe("Un pseudo beauco");
		expect(player.color).toBe("#888888");
		expect(joinPlayer(room, { token: "u", name: "   " }, makeId).ok).toBe(false);
	});

	it("ne publie pas les jetons", () => {
		const { room } = openRoom();
		expect(JSON.stringify(snapshot(room, true))).not.toContain("t-Alice");
	});
});

describe("arbitrage du buzz", () => {
	it("ignore un buzz avant l'ouverture", () => {
		const { room, ids, openedAt } = openRoom();
		buzz(room, ids[0], openedAt - 10, openedAt - 10);
		expect(room.round.buzzes).toHaveLength(0);
	});

	it("donne la victoire à l'appui le plus tôt, pas au premier message reçu", () => {
		const { room, ids, openedAt } = openRoom();
		// Alice appuie à +100 mais son réseau est lent : reçu à +250.
		// Bob appuie à +150 et il est reçu à +160.
		const first = buzz(room, ids[1], openedAt + 150, openedAt + 160);
		buzz(room, ids[0], openedAt + 100, openedAt + 250);
		expect(first.scheduleDecisionAt).toBe(openedAt + 160 + DECISION_DELAY_MS);
		expect(decide(room, first.scheduleDecisionAt)).toBe(true);
		expect(room.round.winnerId).toBe(ids[0]);
	});

	it("ne prend pas de décision avant l'heure prévue", () => {
		const { room, ids, openedAt } = openRoom();
		const { scheduleDecisionAt } = buzz(room, ids[0], openedAt + 50, openedAt + 60);
		expect(decide(room, scheduleDecisionAt - 1)).toBe(false);
		expect(room.round.status).toBe("deciding");
	});

	it("borne l'avance qu'un client peut s'attribuer", () => {
		const { room, ids, openedAt } = openRoom();
		const now = openedAt + 1000;
		buzz(room, ids[0], openedAt, now); // prétend avoir appuyé 1 s plus tôt
		buzz(room, ids[1], now + 500, now); // prétend appuyer dans le futur
		const at = Object.fromEntries(room.round.buzzes.map((b) => [b.playerId, b.at]));
		expect(at[ids[0]]).toBe(now - MAX_LATENCY_MS);
		expect(at[ids[1]]).toBe(now);
	});

	it("ne fait jamais remonter un buzz tardif devant le gagnant", () => {
		const { room, ids, openedAt } = openRoom();
		const { scheduleDecisionAt } = buzz(room, ids[0], openedAt + 300, openedAt + 400);
		decide(room, scheduleDecisionAt);
		// Reçu juste après la décision, avec la plus grande avance autorisée.
		const late = scheduleDecisionAt + 1;
		buzz(room, ids[1], late - 10_000, late);
		expect(room.round.winnerId).toBe(ids[0]);
		expect(room.round.buzzes[0].playerId).toBe(ids[0]);
	});

	it("ne compte qu'un buzz par joueur et refuse les inconnus", () => {
		const { room, ids, openedAt } = openRoom();
		buzz(room, ids[0], openedAt + 10, openedAt + 20);
		buzz(room, ids[0], openedAt + 5, openedAt + 30);
		buzz(room, "intrus", openedAt + 1, openedAt + 30);
		expect(room.round.buzzes).toHaveLength(1);
	});

	it("simule des joueurs aux latences variées", () => {
		const { room, ids, openedAt } = openRoom(["A", "B", "C", "D"]);
		// [appui, latence aller] : D appuie le plus tôt mais a la pire latence.
		const plays = [
			[ids[0], 120, 20],
			[ids[1], 90, 60],
			[ids[2], 200, 5],
			[ids[3], 80, 180],
		];
		const arrivals = plays
			.map(([id, press, lat]) => ({ id, press: openedAt + press, recv: openedAt + press + lat }))
			.sort((a, b) => a.recv - b.recv);
		let decisionAt = null;
		for (const a of arrivals) {
			const r = buzz(room, a.id, a.press, a.recv);
			decisionAt ??= r.scheduleDecisionAt;
		}
		decide(room, decisionAt);
		expect(room.round.winnerId).toBe(ids[3]);
		expect(room.round.buzzes.map((b) => b.playerId)).toEqual([ids[3], ids[1], ids[0], ids[2]]);
	});

	it("publie le classement seulement après la décision", () => {
		const { room, ids, openedAt } = openRoom();
		const { scheduleDecisionAt } = buzz(room, ids[0], openedAt + 40, openedAt + 50);
		expect(snapshot(room, true).round.buzzes).toEqual([]);
		expect(snapshot(room, true).round.buzzedIds).toEqual([ids[0]]);
		decide(room, scheduleDecisionAt);
		expect(snapshot(room, true).round.buzzes).toEqual([{ playerId: ids[0], sinceOpen: 40 }]);
	});

	it("repart d'une manche fermée et vierge", () => {
		const { room, ids, openedAt } = openRoom();
		const { scheduleDecisionAt } = buzz(room, ids[0], openedAt + 40, openedAt + 50);
		decide(room, scheduleDecisionAt);
		nextRound(room);
		expect(room.round).toMatchObject({ n: 2, status: "locked", buzzes: [], winnerId: null });
		buzz(room, ids[1], openedAt + 5000, openedAt + 5000);
		expect(room.round.buzzes).toHaveLength(0);
	});
});

describe("thème", () => {
	it("part du thème par défaut et accepte un thème connu", () => {
		const room = createRoom();
		expect(snapshot(room, true).theme).toBe("arcade");
		setTheme(room, "neon");
		expect(snapshot(room, true).theme).toBe("neon");
	});

	it("ignore un thème inconnu", () => {
		const room = createRoom();
		setTheme(room, "<script>");
		expect(room.theme).toBe("arcade");
	});

	it("donne le thème par défaut à une salle sauvegardée sans thème", () => {
		const room = createRoom();
		delete room.theme;
		expect(snapshot(room, true).theme).toBe("arcade");
	});
});
