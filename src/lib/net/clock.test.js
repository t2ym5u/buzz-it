import { describe, expect, it } from "vitest";
import { ServerClock } from "./clock.js";

describe("ServerClock", () => {
	it("compense un trajet symétrique", () => {
		const clock = new ServerClock();
		// Serveur en avance de 5000 ms, 40 ms d'aller et 40 ms de retour.
		clock.addSample(1000, 1080, 1000 + 40 + 5000);
		expect(clock.offset).toBe(5000);
	});

	it("retient l'échantillon au plus petit aller-retour", () => {
		const clock = new ServerClock();
		clock.addSample(0, 300, 5100); // aller lent : estimation faussée
		clock.addSample(1000, 1020, 6010); // rapide : décalage 5000
		clock.addSample(2000, 2200, 7300);
		expect(clock.offset).toBe(5000);
	});

	it("oublie les vieux échantillons", () => {
		const clock = new ServerClock();
		clock.addSample(0, 2, 101); // très bon, décalage 100
		for (let i = 1; i <= 8; i++) clock.addSample(i * 1000, i * 1000 + 50, i * 1000 + 25 + 200);
		expect(clock.offset).toBe(200);
	});
});
