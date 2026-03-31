import Anthropic from "@anthropic-ai/sdk";
import { AI_MODEL } from "@/lib/config";

const anthropic = new Anthropic({
	apiKey: process.env.ANTHROPIC_API_KEY,
	timeout: 30_000,
});

export interface AiArc {
	name: string;
	start_episode: number;
	end_episode: number;
	description: string;
	is_filler: boolean;
}

function extractJson(text: string): string | null {
	const start = text.indexOf("[");
	if (start === -1) return null;
	for (let i = text.length - 1; i > start; i--) {
		if (text[i] === "]") {
			const candidate = text.slice(start, i + 1);
			try {
				JSON.parse(candidate);
				return candidate;
			} catch {
				/* try shorter */
			}
		}
	}
	return null;
}

function isValidArc(x: unknown): x is AiArc {
	if (typeof x !== "object" || x === null) return false;
	const obj = x as Record<string, unknown>;
	return (
		typeof obj.name === "string" &&
		typeof obj.start_episode === "number" &&
		typeof obj.end_episode === "number" &&
		typeof obj.description === "string" &&
		typeof obj.is_filler === "boolean"
	);
}

/** Generate story arc breakdown for a long-running anime */
export async function generateShowArcs(
	title: string,
	totalEpisodes: number,
	seasonBreakdown: string,
): Promise<AiArc[]> {
	const message = await anthropic.messages.create({
		model: AI_MODEL,
		max_tokens: 2000,
		system: `You are an expert on anime story arcs. You use commonly known fan names for arcs. You are concise and spoiler-light.`,
		messages: [
			{
				role: "user",
				content: `Break down "${title}" (${totalEpisodes} episodes) into its story arcs.

Season breakdown: ${seasonBreakdown}

Rules:
- Use ABSOLUTE episode numbers (1 to ${totalEpisodes}), counting continuously across all seasons
- Every episode must belong to exactly one arc (no gaps, no overlaps)
- Mark filler arcs as is_filler: true
- Use commonly known fan names for arcs
- One-sentence spoiler-light descriptions
- Sort chronologically

Return ONLY a JSON array:
[{"name": "Arc Name", "start_episode": 1, "end_episode": 25, "description": "One sentence description", "is_filler": false}]`,
			},
		],
	});

	const block = message.content[0];
	const text = block?.type === "text" ? block.text : "";
	const jsonStr = extractJson(text);
	if (!jsonStr) return [];

	try {
		const parsed: unknown = JSON.parse(jsonStr);
		if (!Array.isArray(parsed)) return [];
		const arcs = parsed.filter(isValidArc);
		if (arcs.length === 0) return [];
		arcs.sort((a, b) => a.start_episode - b.start_episode);
		return arcs;
	} catch {
		return [];
	}
}
