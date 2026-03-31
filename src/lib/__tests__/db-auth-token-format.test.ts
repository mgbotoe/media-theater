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

import { validateSyncRequest } from "@/lib/db/auth";
import { db } from "@/lib/db/client";

function makeRequest(token: string): NextRequest {
	return new NextRequest("http://localhost:3000/api/sync/diary", {
		method: "POST",
		headers: { Authorization: `Bearer ${token}` },
	});
}

beforeEach(() => {
	vi.clearAllMocks();
});

describe("token format validation in single-user fallback", () => {
	function mockTokenNotFound() {
		(db.select as Mock).mockImplementation(() => ({
			from: vi.fn().mockImplementation(() => ({
				where: vi.fn().mockReturnValue({
					get: vi.fn().mockResolvedValue(undefined),
				}),
			})),
		}));
	}

	it("rejects garbage tokens before querying all users", async () => {
		mockTokenNotFound();

		const result = await validateSyncRequest(makeRequest("not-a-real-token"));
		expect(result).toBeNull();

		// Should only call select once (token lookup), not twice (no all-users query)
		expect(db.select).toHaveBeenCalledTimes(1);
	});

	it("rejects short tokens", async () => {
		mockTokenNotFound();

		const result = await validateSyncRequest(makeRequest("abc123"));
		expect(result).toBeNull();
		expect(db.select).toHaveBeenCalledTimes(1);
	});

	it("rejects tokens with invalid characters", async () => {
		mockTokenNotFound();

		// 64 chars but contains non-hex characters
		const badToken = "g".repeat(64);
		const result = await validateSyncRequest(makeRequest(badToken));
		expect(result).toBeNull();
		expect(db.select).toHaveBeenCalledTimes(1);
	});

	it("accepts valid 64-char hex tokens for single-user fallback", async () => {
		const validToken = "a1b2c3d4".repeat(8); // 64 hex chars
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
				return [
					{
						id: 1,
						accessToken: "new-server-token",
						refreshToken: "refresh",
						tokenExpiresAt: Math.floor(Date.now() / 1000) + 3600,
					},
				];
			}),
		}));

		const result = await validateSyncRequest(makeRequest(validToken));

		expect(result).not.toBeNull();
		expect(result!.userId).toBe(1);
		expect(result!.newToken).toBe("new-server-token");
		// Should have queried twice: token lookup + all-users fallback
		expect(db.select).toHaveBeenCalledTimes(2);
	});
});
