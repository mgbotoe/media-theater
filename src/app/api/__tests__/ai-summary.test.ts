import { beforeEach, describe, expect, it, type Mock, vi } from "vitest";

vi.mock("@/lib/ai", () => ({
	getAiSummary: vi.fn(),
}));
vi.mock("@/lib/ai-guard", () => ({
	validateAiRequest: vi.fn(),
}));
vi.mock("@/lib/db/client", () => ({
	db: {
		select: vi.fn(() => ({
			from: vi.fn(() => ({
				where: vi.fn(() => ({
					get: vi.fn(() => null), // cache miss by default
				})),
			})),
		})),
		insert: vi.fn(() => ({
			values: vi.fn(() => ({
				onConflictDoUpdate: vi.fn(() => ({
					target: null,
					set: null,
				})),
			})),
		})),
	},
}));
vi.mock("@/lib/db/schema", () => ({
	aiCache: { key: "key" },
}));

import { POST } from "@/app/api/ai/summary/route";
import { getAiSummary } from "@/lib/ai";
import { validateAiRequest } from "@/lib/ai-guard";

function makeRequest(body: Record<string, unknown>): Request {
	return new Request("http://localhost:3000/api/ai/summary", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});
}

beforeEach(() => {
	vi.clearAllMocks();
	(validateAiRequest as Mock).mockReturnValue(null);
});

describe("POST /api/ai/summary", () => {
	it("returns 400 when title is missing", async () => {
		const res = await POST(makeRequest({ overview: "test" }) as never);
		expect(res.status).toBe(400);
	});

	it("returns 400 when title is not a string", async () => {
		const res = await POST(makeRequest({ title: 123 }) as never);
		expect(res.status).toBe(400);
	});

	it("returns summary on success", async () => {
		const mockSummary = { vibe: "Dark thriller", hook: "A must-watch" };
		(getAiSummary as Mock).mockResolvedValue(mockSummary);

		const res = await POST(
			makeRequest({
				title: "Fight Club",
				year: 1999,
				overview: "Test",
				genres: ["Drama"],
			}) as never,
		);
		const body = await res.json();

		expect(res.status).toBe(200);
		expect(body.summary).toEqual(mockSummary);
		expect(body.cached).toBeUndefined();
	});

	it("returns 500 when AI returns null", async () => {
		(getAiSummary as Mock).mockResolvedValue(null);

		const res = await POST(makeRequest({ title: "Test Movie" }) as never);
		expect(res.status).toBe(500);
	});

	it("returns 500 on AI error", async () => {
		(getAiSummary as Mock).mockRejectedValue(new Error("Claude error"));

		const res = await POST(makeRequest({ title: "Test Movie" }) as never);
		expect(res.status).toBe(500);
	});

	it("returns rate limit when guarded", async () => {
		(validateAiRequest as Mock).mockReturnValue(
			Response.json({ error: "Too many requests" }, { status: 429 }),
		);

		const res = await POST(makeRequest({ title: "Test" }) as never);
		expect(res.status).toBe(429);
	});
});
