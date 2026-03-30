import { beforeEach, describe, expect, it, type Mock, vi } from "vitest";

vi.mock("@/lib/ai", () => ({
	getAiRecommendations: vi.fn(),
}));
vi.mock("@/lib/ai-guard", () => ({
	validateAiRequest: vi.fn(),
}));
vi.mock("@/lib/enrich", () => ({
	lookupAiTitle: vi.fn(),
}));

import { POST } from "@/app/api/ai/recommend/route";
import { getAiRecommendations } from "@/lib/ai";
import { validateAiRequest } from "@/lib/ai-guard";
import { lookupAiTitle } from "@/lib/enrich";

function makeRequest(body: Record<string, unknown>): Request {
	return new Request("http://localhost:3000/api/ai/recommend", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});
}

beforeEach(() => {
	vi.clearAllMocks();
	(validateAiRequest as Mock).mockReturnValue(null); // no rate limit
});

describe("POST /api/ai/recommend", () => {
	it("returns 400 for invalid mood", async () => {
		const res = await POST(makeRequest({ mood: "not-a-mood" }) as never);
		expect(res.status).toBe(400);
		const body = await res.json();
		expect(body.error).toBe("Invalid mood");
	});

	it("returns 400 for empty mood", async () => {
		const res = await POST(makeRequest({ mood: "" }) as never);
		expect(res.status).toBe(400);
	});

	it("returns rate limit response when guarded", async () => {
		const mockResponse = Response.json({ error: "Too many AI requests" }, { status: 429 });
		(validateAiRequest as Mock).mockReturnValue(mockResponse);

		const res = await POST(makeRequest({ mood: "adrenaline-rush" }) as never);
		expect(res.status).toBe(429);
	});

	it("returns recommendations on success", async () => {
		(getAiRecommendations as Mock).mockResolvedValue([
			{
				title: "Mad Max: Fury Road",
				year: 2015,
				type: "movie",
				reason: "Epic action",
				vibe_tags: ["action"],
			},
		]);
		(lookupAiTitle as Mock).mockResolvedValue({
			id: "movie-76341",
			posterPath: "/mm.jpg",
			score: 85,
		});

		const res = await POST(makeRequest({ mood: "adrenaline-rush" }) as never);
		const body = await res.json();

		expect(res.status).toBe(200);
		expect(body.recommendations).toHaveLength(1);
		expect(body.recommendations[0].title).toBe("Mad Max: Fury Road");
		expect(body.recommendations[0].reason).toBe("Epic action");
	});

	it("handles partial lookup failures gracefully", async () => {
		(getAiRecommendations as Mock).mockResolvedValue([
			{ title: "Good Movie", year: 2020, type: "movie", reason: "A", vibe_tags: [] },
			{ title: "Bad Lookup", year: 2020, type: "movie", reason: "B", vibe_tags: [] },
		]);
		(lookupAiTitle as Mock)
			.mockResolvedValueOnce({ id: "movie-1", posterPath: null, score: null })
			.mockRejectedValueOnce(new Error("TMDB down"));

		const res = await POST(makeRequest({ mood: "need-a-laugh" }) as never);
		const body = await res.json();

		// Should still return the one that succeeded
		expect(body.recommendations).toHaveLength(1);
	});

	it("returns 500 when AI completely fails", async () => {
		(getAiRecommendations as Mock).mockRejectedValue(new Error("Claude down"));

		const res = await POST(makeRequest({ mood: "adrenaline-rush" }) as never);
		expect(res.status).toBe(500);
	});
});
