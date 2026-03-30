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
	},
}));
vi.mock("@/lib/trakt", () => ({
	refreshTraktToken: vi.fn(),
}));

import { GET } from "@/app/api/auth/me/route";
import { db } from "@/lib/db/client";
import { refreshTraktToken } from "@/lib/trakt";

function makeRequest(token?: string): Request {
	const headers: Record<string, string> = {};
	if (token) headers.Authorization = `Bearer ${token}`;
	return new Request("http://localhost:3000/api/auth/me", { headers });
}

function mockDbSelectUser(user: Record<string, unknown> | undefined) {
	(db.select as Mock).mockReturnValue({
		from: vi.fn().mockReturnValue({
			where: vi.fn().mockReturnValue({
				get: vi.fn().mockResolvedValue(user),
			}),
		}),
	});
}

beforeEach(() => {
	vi.clearAllMocks();
});

describe("GET /api/auth/me", () => {
	it("returns 401 without Authorization header", async () => {
		const res = await GET(makeRequest() as never);
		expect(res.status).toBe(401);
	});

	it("returns 401 with non-Bearer auth", async () => {
		const res = await GET(
			new Request("http://localhost:3000/api/auth/me", {
				headers: { Authorization: "Basic abc" },
			}) as never,
		);
		expect(res.status).toBe(401);
	});

	it("returns 401 when user not found", async () => {
		mockDbSelectUser(undefined);

		const res = await GET(makeRequest("invalid-token") as never);
		expect(res.status).toBe(401);
	});

	it("returns user data for valid non-expired token", async () => {
		const futureExpiry = Math.floor(Date.now() / 1000) + 3600;
		mockDbSelectUser({
			id: 1,
			username: "testuser",
			accessToken: "valid-token",
			refreshToken: "refresh-token",
			tokenExpiresAt: futureExpiry,
		});

		const res = await GET(makeRequest("valid-token") as never);
		const body = await res.json();

		expect(res.status).toBe(200);
		expect(body.userId).toBe(1);
		expect(body.username).toBe("testuser");
		expect(body.newToken).toBeUndefined();
	});

	it("refreshes expired token and returns new token", async () => {
		const pastExpiry = Math.floor(Date.now() / 1000) - 3600;
		mockDbSelectUser({
			id: 1,
			username: "testuser",
			accessToken: "old-token",
			refreshToken: "refresh-token",
			tokenExpiresAt: pastExpiry,
		});

		(refreshTraktToken as Mock).mockResolvedValue({
			access_token: "new-access-token",
			refresh_token: "new-refresh-token",
			created_at: Math.floor(Date.now() / 1000),
			expires_in: 7776000,
		});

		(db.update as Mock).mockReturnValue({
			set: vi.fn().mockReturnValue({
				where: vi.fn().mockResolvedValue(undefined),
			}),
		});

		const res = await GET(makeRequest("old-token") as never);
		const body = await res.json();

		expect(res.status).toBe(200);
		expect(body.newToken).toBe("new-access-token");
		expect(refreshTraktToken).toHaveBeenCalled();
	});

	it("returns 401 when token refresh fails", async () => {
		const pastExpiry = Math.floor(Date.now() / 1000) - 3600;
		mockDbSelectUser({
			id: 1,
			username: "testuser",
			accessToken: "old-token",
			refreshToken: "bad-refresh",
			tokenExpiresAt: pastExpiry,
		});

		(refreshTraktToken as Mock).mockRejectedValue(new Error("Refresh failed"));

		const res = await GET(makeRequest("old-token") as never);
		expect(res.status).toBe(401);
	});
});
