import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, type Mock, vi } from "vitest";

vi.mock("@/lib/db/client", () => ({
	db: {
		select: vi.fn(),
		update: vi.fn(),
	},
}));
vi.mock("@/lib/db/schema", () => ({
	traktUsers: {
		accessToken: "accessToken",
		id: "id",
		refreshToken: "refreshToken",
		tokenExpiresAt: "tokenExpiresAt",
	},
}));
vi.mock("@/lib/trakt", () => ({
	refreshTraktToken: vi.fn(),
}));

import { validatePublicRead, validateSyncRequest } from "@/lib/db/auth";
import { db } from "@/lib/db/client";
import { refreshTraktToken } from "@/lib/trakt";

function makeRequest(token?: string, method = "GET"): NextRequest {
	const headers: Record<string, string> = {};
	if (token) headers.Authorization = `Bearer ${token}`;
	return new NextRequest("http://localhost:3000/api/sync/diary", {
		method,
		headers,
	});
}

function mockUserLookup(user: Record<string, unknown> | undefined) {
	(db.select as Mock).mockReturnValue({
		from: vi.fn().mockReturnValue({
			where: vi.fn().mockReturnValue({
				get: vi.fn().mockResolvedValue(user),
			}),
		}),
	});
}

function mockAllUsersLookup(users: Record<string, unknown>[]) {
	let callCount = 0;
	(db.select as Mock).mockImplementation(() => ({
		from: vi.fn().mockImplementation(() => {
			callCount++;
			if (callCount === 1) {
				// First call: lookup by token (returns undefined for mismatch)
				return {
					where: vi.fn().mockReturnValue({
						get: vi.fn().mockResolvedValue(undefined),
					}),
				};
			}
			// Second call: get all users (no where clause returns array)
			return users;
		}),
	}));
}

function mockDbUpdate() {
	(db.update as Mock).mockReturnValue({
		set: vi.fn().mockReturnValue({
			where: vi.fn().mockResolvedValue(undefined),
		}),
	});
}

beforeEach(() => {
	vi.clearAllMocks();
	// Reset PUBLIC_USER_ID env
	delete process.env.PUBLIC_USER_ID;
});

describe("validateSyncRequest", () => {
	it("returns null without auth header", async () => {
		const result = await validateSyncRequest(makeRequest());
		expect(result).toBeNull();
	});

	it("returns null for non-Bearer auth", async () => {
		const req = new NextRequest("http://localhost:3000/api/test", {
			headers: { Authorization: "Basic abc" },
		});
		const result = await validateSyncRequest(req);
		expect(result).toBeNull();
	});

	it("returns userId + accessToken for valid non-expired token", async () => {
		const futureExpiry = Math.floor(Date.now() / 1000) + 3600;
		mockUserLookup({
			id: 1,
			accessToken: "valid-token",
			refreshToken: "refresh",
			tokenExpiresAt: futureExpiry,
		});

		const result = await validateSyncRequest(makeRequest("valid-token"));

		expect(result).not.toBeNull();
		expect(result!.userId).toBe(1);
		expect(result!.accessToken).toBe("valid-token");
		expect(result!.newToken).toBeUndefined();
	});

	it("refreshes expired token and returns new token", async () => {
		const pastExpiry = Math.floor(Date.now() / 1000) - 3600;
		mockUserLookup({
			id: 1,
			accessToken: "expired-token",
			refreshToken: "refresh-token",
			tokenExpiresAt: pastExpiry,
		});
		mockDbUpdate();

		(refreshTraktToken as Mock).mockResolvedValue({
			access_token: "new-access",
			refresh_token: "new-refresh",
			created_at: Math.floor(Date.now() / 1000),
			expires_in: 7776000,
		});

		const result = await validateSyncRequest(makeRequest("expired-token"));

		expect(result).not.toBeNull();
		expect(result!.accessToken).toBe("new-access");
		expect(result!.newToken).toBe("new-access");
		expect(refreshTraktToken).toHaveBeenCalledWith("refresh-token", expect.any(String));
	});

	it("recovers from token mismatch with single-user fallback", async () => {
		// First lookup by token fails, second gets all users (1 user)
		let callCount = 0;
		(db.select as Mock).mockImplementation(() => ({
			from: vi.fn().mockImplementation(() => {
				callCount++;
				if (callCount === 1) {
					return {
						where: vi.fn().mockReturnValue({
							get: vi.fn().mockResolvedValue(undefined),
						}),
					};
				}
				// Return array of all users (single-user recovery)
				return [
					{
						id: 1,
						accessToken: "server-refreshed-token",
						refreshToken: "refresh",
						tokenExpiresAt: Math.floor(Date.now() / 1000) + 3600,
					},
				];
			}),
		}));

		// Must be a valid 64-char hex token to pass format check
		const result = await validateSyncRequest(makeRequest("a1b2c3d4".repeat(8)));

		expect(result).not.toBeNull();
		expect(result!.userId).toBe(1);
		expect(result!.newToken).toBe("server-refreshed-token");
	});

	it("returns null when token not found and multiple users exist", async () => {
		let callCount = 0;
		(db.select as Mock).mockImplementation(() => ({
			from: vi.fn().mockImplementation(() => {
				callCount++;
				if (callCount === 1) {
					return {
						where: vi.fn().mockReturnValue({
							get: vi.fn().mockResolvedValue(undefined),
						}),
					};
				}
				// Multiple users — can't do single-user fallback
				return [
					{ id: 1, accessToken: "a" },
					{ id: 2, accessToken: "b" },
				];
			}),
		}));

		const result = await validateSyncRequest(makeRequest("unknown-token"));
		expect(result).toBeNull();
	});

	it("handles refresh failure with concurrent refresh recovery", async () => {
		const pastExpiry = Math.floor(Date.now() / 1000) - 3600;
		const futureExpiry = Math.floor(Date.now() / 1000) + 3600;

		let callCount = 0;
		(db.select as Mock).mockImplementation(() => ({
			from: vi.fn().mockImplementation(() => {
				callCount++;
				if (callCount === 1) {
					// Initial lookup
					return {
						where: vi.fn().mockReturnValue({
							get: vi.fn().mockResolvedValue({
								id: 1,
								accessToken: "expired",
								refreshToken: "refresh",
								tokenExpiresAt: pastExpiry,
							}),
						}),
					};
				}
				// Recovery lookup after refresh fails — concurrent refresh succeeded
				return {
					where: vi.fn().mockReturnValue({
						get: vi.fn().mockResolvedValue({
							id: 1,
							accessToken: "concurrent-refreshed",
							tokenExpiresAt: futureExpiry,
						}),
					}),
				};
			}),
		}));

		(refreshTraktToken as Mock).mockRejectedValue(new Error("Trakt down"));

		const result = await validateSyncRequest(makeRequest("expired"));

		expect(result).not.toBeNull();
		expect(result!.accessToken).toBe("concurrent-refreshed");
		expect(result!.newToken).toBe("concurrent-refreshed");
	});

	it("returns null when refresh fails and no concurrent recovery", async () => {
		const pastExpiry = Math.floor(Date.now() / 1000) - 3600;

		let callCount = 0;
		(db.select as Mock).mockImplementation(() => ({
			from: vi.fn().mockImplementation(() => {
				callCount++;
				if (callCount === 1) {
					return {
						where: vi.fn().mockReturnValue({
							get: vi.fn().mockResolvedValue({
								id: 1,
								accessToken: "expired",
								refreshToken: "refresh",
								tokenExpiresAt: pastExpiry,
							}),
						}),
					};
				}
				// Recovery lookup — still expired
				return {
					where: vi.fn().mockReturnValue({
						get: vi.fn().mockResolvedValue({
							id: 1,
							accessToken: "expired",
							tokenExpiresAt: pastExpiry,
						}),
					}),
				};
			}),
		}));

		(refreshTraktToken as Mock).mockRejectedValue(new Error("fail"));

		const result = await validateSyncRequest(makeRequest("expired"));
		expect(result).toBeNull();
	});
});

describe("validatePublicRead", () => {
	it("falls back to public user for GET requests", async () => {
		process.env.PUBLIC_USER_ID = "99";

		// No auth header → validateSyncRequest returns null
		mockUserLookup(undefined);
		let callCount = 0;
		(db.select as Mock).mockImplementation(() => ({
			from: vi.fn().mockImplementation(() => {
				callCount++;
				if (callCount === 1) {
					return {
						where: vi.fn().mockReturnValue({
							get: vi.fn().mockResolvedValue(undefined),
						}),
					};
				}
				return []; // no users for single-user fallback
			}),
		}));

		const result = await validatePublicRead(makeRequest(undefined, "GET"));

		expect(result).not.toBeNull();
		expect(result!.userId).toBe(99);
		expect(result!.isPublic).toBe(true);
		expect(result!.accessToken).toBeNull();
	});

	it("returns null for POST without auth", async () => {
		process.env.PUBLIC_USER_ID = "99";

		(db.select as Mock).mockImplementation(() => ({
			from: vi.fn().mockImplementation(() => {
				return {
					where: vi.fn().mockReturnValue({
						get: vi.fn().mockResolvedValue(undefined),
					}),
				};
			}),
		}));

		const result = await validatePublicRead(makeRequest(undefined, "POST"));
		expect(result).toBeNull();
	});

	it("returns null for GET without auth and no PUBLIC_USER_ID", async () => {
		(db.select as Mock).mockImplementation(() => ({
			from: vi.fn().mockImplementation(() => {
				return {
					where: vi.fn().mockReturnValue({
						get: vi.fn().mockResolvedValue(undefined),
					}),
				};
			}),
		}));

		const result = await validatePublicRead(makeRequest(undefined, "GET"));
		expect(result).toBeNull();
	});
});
