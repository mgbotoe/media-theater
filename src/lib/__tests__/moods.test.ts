import { describe, expect, it } from "vitest";
import { MOODS, VALID_MOODS } from "@/lib/moods";

describe("MOODS", () => {
	it("has 17 mood options", () => {
		expect(MOODS).toHaveLength(17);
	});

	it("all values are unique", () => {
		const values = MOODS.map((m) => m.value);
		expect(new Set(values).size).toBe(values.length);
	});

	it("all emojis are unique", () => {
		const emojis = MOODS.map((m) => m.emoji);
		expect(new Set(emojis).size).toBe(emojis.length);
	});

	it("values are kebab-case", () => {
		for (const mood of MOODS) {
			expect(mood.value).toMatch(/^[a-z]+(-[a-z]+)*$/);
		}
	});
});

describe("VALID_MOODS", () => {
	it("contains all mood values", () => {
		for (const mood of MOODS) {
			expect(VALID_MOODS.has(mood.value)).toBe(true);
		}
	});

	it("rejects invalid moods", () => {
		expect(VALID_MOODS.has("not-a-mood")).toBe(false);
	});
});
