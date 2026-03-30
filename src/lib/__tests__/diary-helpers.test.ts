import { describe, expect, it } from "vitest";
import { normalizeTimestamp, watchedAtComparator } from "@/lib/hooks/use-diary";

describe("normalizeTimestamp", () => {
	it("normalizes millisecond precision to .000Z", () => {
		expect(normalizeTimestamp("2024-03-15T20:30:00.123Z")).toBe("2024-03-15T20:30:00.000Z");
	});

	it("normalizes sub-second Trakt timestamps", () => {
		expect(normalizeTimestamp("2024-03-15T20:30:00.000Z")).toBe("2024-03-15T20:30:00.000Z");
	});

	it("leaves timestamps without sub-seconds unchanged", () => {
		expect(normalizeTimestamp("2024-03-15T20:30:00Z")).toBe("2024-03-15T20:30:00Z");
	});

	it("returns empty string for empty input", () => {
		expect(normalizeTimestamp("")).toBe("");
	});

	it("handles high-precision timestamps", () => {
		expect(normalizeTimestamp("2024-03-15T20:30:00.123456Z")).toBe("2024-03-15T20:30:00.000Z");
	});
});

describe("watchedAtComparator", () => {
	it("sorts newer entries first (descending)", () => {
		const a = { watchedAt: "2024-03-15T20:00:00Z" };
		const b = { watchedAt: "2024-03-10T20:00:00Z" };
		expect(watchedAtComparator(a, b)).toBeLessThan(0); // a is newer, should come first
	});

	it("returns 0 for same timestamps", () => {
		const a = { watchedAt: "2024-03-15T20:00:00Z" };
		const b = { watchedAt: "2024-03-15T20:00:00Z" };
		expect(watchedAtComparator(a, b)).toBe(0);
	});

	it("handles empty watchedAt (skeleton entries)", () => {
		const real = { watchedAt: "2024-03-15T20:00:00Z" };
		const skeleton = { watchedAt: "" };
		// Real entries should sort before skeletons
		expect(watchedAtComparator(real, skeleton)).toBeLessThan(0);
	});

	it("handles two empty entries", () => {
		const a = { watchedAt: "" };
		const b = { watchedAt: "" };
		expect(watchedAtComparator(a, b)).toBe(0);
	});
});
