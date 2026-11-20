import { describe, expect, it } from "vitest";
import { THEMES } from "../themes.js";
import { MESSAGES } from "./messages.js";

describe("messages", () => {
	it("ont les mêmes clés en français et en anglais", () => {
		expect(Object.keys(MESSAGES.en).sort()).toEqual(Object.keys(MESSAGES.fr).sort());
	});

	it("utilisent les mêmes paramètres dans les deux langues", () => {
		const params = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
		for (const key of Object.keys(MESSAGES.fr)) {
			expect(params(MESSAGES.en[key]), key).toEqual(params(MESSAGES.fr[key]));
		}
	});

	it("nomment chaque thème", () => {
		for (const { id } of THEMES) expect(MESSAGES.fr[`theme.${id}`], id).toBeTruthy();
	});
});
