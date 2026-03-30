import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getAuthSnapshot, updateStoredToken } from "@/lib/hooks/use-auth";

// Mock localStorage
const store = new Map<string, string>();
const localStorageMock = {
	getItem: vi.fn((key: string) => store.get(key) ?? null),
	setItem: vi.fn((key: string, value: string) => store.set(key, value)),
	removeItem: vi.fn((key: string) => store.delete(key)),
	clear: vi.fn(() => store.clear()),
	length: 0,
	key: vi.fn(() => null),
};

beforeEach(() => {
	store.clear();
	vi.stubGlobal("localStorage", localStorageMock);
	vi.stubGlobal("window", {
		localStorage: localStorageMock,
		addEventListener: vi.fn(),
		removeEventListener: vi.fn(),
	});
});

afterEach(() => {
	vi.unstubAllGlobals();
});

describe("getAuthSnapshot", () => {
	it("returns empty auth when no data in localStorage", () => {
		const auth = getAuthSnapshot();
		expect(auth.isAuthenticated).toBe(false);
		expect(auth.token).toBeNull();
		expect(auth.userId).toBeNull();
		expect(auth.username).toBeNull();
	});

	it("returns empty auth when token is missing", () => {
		store.set("cinevault-trakt-user", JSON.stringify({ id: 1, username: "test" }));
		const auth = getAuthSnapshot();
		expect(auth.isAuthenticated).toBe(false);
	});

	it("returns empty auth when user is missing", () => {
		store.set("cinevault-trakt-token", JSON.stringify({ access_token: "abc" }));
		const auth = getAuthSnapshot();
		expect(auth.isAuthenticated).toBe(false);
	});

	it("returns authenticated state with valid data", () => {
		store.set("cinevault-trakt-token", JSON.stringify({ access_token: "valid-token" }));
		store.set("cinevault-trakt-user", JSON.stringify({ id: 42, username: "moviefan" }));

		const auth = getAuthSnapshot();
		expect(auth.isAuthenticated).toBe(true);
		expect(auth.token).toBe("valid-token");
		expect(auth.userId).toBe(42);
		expect(auth.username).toBe("moviefan");
	});

	it("returns empty auth for corrupt JSON", () => {
		store.set("cinevault-trakt-token", "not-json");
		store.set("cinevault-trakt-user", "also-not-json");

		const auth = getAuthSnapshot();
		expect(auth.isAuthenticated).toBe(false);
	});

	it("validates access_token is a string", () => {
		store.set("cinevault-trakt-token", JSON.stringify({ access_token: 12345 }));
		store.set("cinevault-trakt-user", JSON.stringify({ id: 1, username: "test" }));

		const auth = getAuthSnapshot();
		expect(auth.isAuthenticated).toBe(false);
	});

	it("validates userId is a number", () => {
		store.set("cinevault-trakt-token", JSON.stringify({ access_token: "token" }));
		store.set("cinevault-trakt-user", JSON.stringify({ id: "not-a-number", username: "test" }));

		const auth = getAuthSnapshot();
		expect(auth.isAuthenticated).toBe(false);
	});
});

describe("updateStoredToken", () => {
	it("updates access_token in localStorage", () => {
		store.set(
			"cinevault-trakt-token",
			JSON.stringify({ access_token: "old-token", token_type: "Bearer" }),
		);

		updateStoredToken("new-token");

		const stored = JSON.parse(store.get("cinevault-trakt-token")!);
		expect(stored.access_token).toBe("new-token");
		expect(stored.token_type).toBe("Bearer"); // preserved
	});

	it("does nothing when no token in localStorage", () => {
		updateStoredToken("new-token");
		expect(store.has("cinevault-trakt-token")).toBe(false);
	});

	it("handles corrupt stored token gracefully", () => {
		store.set("cinevault-trakt-token", "not-json");
		// Should not throw
		expect(() => updateStoredToken("new-token")).not.toThrow();
	});
});
