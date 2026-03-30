import { describe, expect, it } from "vitest";
import {
	extractYear,
	formatRating,
	formatRuntime,
	getScoreTier,
	isValidSlug,
	parseSlug,
	scoreTierTextClass,
	slugify,
} from "@/lib/utils";

describe("slugify", () => {
	it("creates movie slug", () => {
		expect(slugify("movie", 550)).toBe("movie-550");
	});

	it("creates tv slug", () => {
		expect(slugify("tv", 1396)).toBe("tv-1396");
	});
});

describe("parseSlug", () => {
	it("parses movie slug", () => {
		expect(parseSlug("movie-550")).toEqual({ type: "movie", tmdbId: 550 });
	});

	it("parses tv slug", () => {
		expect(parseSlug("tv-1396")).toEqual({ type: "tv", tmdbId: 1396 });
	});

	it("returns null for invalid slug", () => {
		expect(parseSlug("invalid")).toBeNull();
		expect(parseSlug("person-123")).toBeNull();
		expect(parseSlug("movie-")).toBeNull();
		expect(parseSlug("")).toBeNull();
		expect(parseSlug("movie-abc")).toBeNull();
	});

	it("round-trips with slugify", () => {
		const slug = slugify("movie", 550);
		const parsed = parseSlug(slug);
		expect(parsed).toEqual({ type: "movie", tmdbId: 550 });
	});
});

describe("isValidSlug", () => {
	it("accepts valid slugs", () => {
		expect(isValidSlug("movie-550")).toBe(true);
		expect(isValidSlug("tv-1396")).toBe(true);
		expect(isValidSlug("movie-0")).toBe(true);
	});

	it("rejects invalid slugs", () => {
		expect(isValidSlug("person-123")).toBe(false);
		expect(isValidSlug("movie-")).toBe(false);
		expect(isValidSlug("550")).toBe(false);
		expect(isValidSlug("")).toBe(false);
	});
});

describe("extractYear", () => {
	it("extracts year from date string", () => {
		expect(extractYear("2024-01-15")).toBe(2024);
		expect(extractYear("1999-12-31")).toBe(1999);
	});

	it("returns null for empty/missing dates", () => {
		expect(extractYear(null)).toBeNull();
		expect(extractYear(undefined)).toBeNull();
		expect(extractYear("")).toBeNull();
	});

	it("handles malformed dates", () => {
		expect(extractYear("not-a-date")).toBeNull();
	});
});

describe("formatRating", () => {
	it("formats score out of 10 with decimal", () => {
		expect(formatRating(7.5)).toBe("7.5");
		expect(formatRating(10)).toBe("10.0");
	});

	it("formats percentage for maxValue 100", () => {
		expect(formatRating(85, 100)).toBe("85%");
		expect(formatRating(72.4, 100)).toBe("72%");
	});

	it("returns N/A for null", () => {
		expect(formatRating(null)).toBe("N/A");
	});
});

describe("formatRuntime", () => {
	it("formats hours and minutes", () => {
		expect(formatRuntime(148)).toBe("2h 28m");
	});

	it("formats minutes only when under 1 hour", () => {
		expect(formatRuntime(45)).toBe("45m");
	});

	it("formats hours only when even", () => {
		expect(formatRuntime(120)).toBe("2h");
	});

	it("handles zero", () => {
		expect(formatRuntime(0)).toBe("0m");
	});
});

describe("getScoreTier", () => {
	it("returns correct tiers for boundary values", () => {
		expect(getScoreTier(75)).toBe("great");
		expect(getScoreTier(100)).toBe("great");
		expect(getScoreTier(74)).toBe("good");
		expect(getScoreTier(60)).toBe("good");
		expect(getScoreTier(59)).toBe("meh");
		expect(getScoreTier(40)).toBe("meh");
		expect(getScoreTier(39)).toBe("bad");
		expect(getScoreTier(0)).toBe("bad");
	});
});

describe("scoreTierTextClass", () => {
	it("returns correct CSS classes", () => {
		expect(scoreTierTextClass("great")).toBe("text-rating-great");
		expect(scoreTierTextClass("good")).toBe("text-rating-good");
		expect(scoreTierTextClass("meh")).toBe("text-rating-meh");
		expect(scoreTierTextClass("bad")).toBe("text-rating-bad");
	});
});
