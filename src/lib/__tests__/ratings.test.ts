import { describe, expect, it } from "vitest";
import { DEFAULT_IMPORT_RATING, EMOJI_LABELS, EMOJI_RATINGS, EMOJI_SCORES } from "@/lib/ratings";

describe("EMOJI_RATINGS", () => {
	it("has 6 rating options", () => {
		expect(EMOJI_RATINGS).toHaveLength(6);
	});

	it("scores are in descending order", () => {
		for (let i = 1; i < EMOJI_RATINGS.length; i++) {
			expect(EMOJI_RATINGS[i].score).toBeLessThan(EMOJI_RATINGS[i - 1].score);
		}
	});

	it("all emojis are unique", () => {
		const emojis = EMOJI_RATINGS.map((r) => r.emoji);
		expect(new Set(emojis).size).toBe(emojis.length);
	});
});

describe("EMOJI_LABELS", () => {
	it("maps each emoji to its label", () => {
		for (const rating of EMOJI_RATINGS) {
			expect(EMOJI_LABELS[rating.emoji]).toBe(rating.label);
		}
	});
});

describe("EMOJI_SCORES", () => {
	it("maps each emoji to its score", () => {
		for (const rating of EMOJI_RATINGS) {
			expect(EMOJI_SCORES[rating.emoji]).toBe(rating.score);
		}
	});

	it("highest score is 10, lowest is 2", () => {
		const scores = Object.values(EMOJI_SCORES);
		expect(Math.max(...scores)).toBe(10);
		expect(Math.min(...scores)).toBe(2);
	});
});

describe("DEFAULT_IMPORT_RATING", () => {
	it("is a valid emoji from the ratings list", () => {
		expect(EMOJI_LABELS[DEFAULT_IMPORT_RATING]).toBeDefined();
	});
});
