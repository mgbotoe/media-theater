import { describe, expect, it } from "vitest";
import {
	GENRES,
	TMDB_BACKDROP_SIZES,
	TMDB_IMAGE_BASE,
	TMDB_POSTER_SIZES,
	TMDB_PROFILE_SIZES,
	tmdbBackdropUrl,
	tmdbPosterUrl,
	tmdbProfileUrl,
} from "@/lib/constants";

describe("tmdbPosterUrl", () => {
	it("builds URL with default size (md)", () => {
		expect(tmdbPosterUrl("/abc.jpg")).toBe(`${TMDB_IMAGE_BASE}/${TMDB_POSTER_SIZES.md}/abc.jpg`);
	});

	it("builds URL with specified size", () => {
		expect(tmdbPosterUrl("/abc.jpg", "xl")).toBe(
			`${TMDB_IMAGE_BASE}/${TMDB_POSTER_SIZES.xl}/abc.jpg`,
		);
	});

	it("returns null for null path", () => {
		expect(tmdbPosterUrl(null)).toBeNull();
	});
});

describe("tmdbBackdropUrl", () => {
	it("builds URL with default size (lg)", () => {
		expect(tmdbBackdropUrl("/bg.jpg")).toBe(`${TMDB_IMAGE_BASE}/${TMDB_BACKDROP_SIZES.lg}/bg.jpg`);
	});

	it("returns null for null path", () => {
		expect(tmdbBackdropUrl(null)).toBeNull();
	});
});

describe("tmdbProfileUrl", () => {
	it("builds URL with default size (md)", () => {
		expect(tmdbProfileUrl("/face.jpg")).toBe(
			`${TMDB_IMAGE_BASE}/${TMDB_PROFILE_SIZES.md}/face.jpg`,
		);
	});

	it("returns null for null path", () => {
		expect(tmdbProfileUrl(null)).toBeNull();
	});
});

describe("GENRES", () => {
	it("contains common genres", () => {
		expect(GENRES[28]).toBe("Action");
		expect(GENRES[35]).toBe("Comedy");
		expect(GENRES[18]).toBe("Drama");
		expect(GENRES[27]).toBe("Horror");
		expect(GENRES[878]).toBe("Science Fiction");
	});

	it("contains TV-specific genres", () => {
		expect(GENRES[10759]).toBe("Action & Adventure");
		expect(GENRES[10765]).toBe("Sci-Fi & Fantasy");
	});
});
