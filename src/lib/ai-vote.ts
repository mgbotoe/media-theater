import Anthropic from "@anthropic-ai/sdk";
import { AI_MODEL } from "@/lib/config";

const anthropic = new Anthropic({
	apiKey: process.env.ANTHROPIC_API_KEY,
	timeout: 25_000,
});

const SYSTEM_PROMPT = `You are CineVault's AI movie expert. You have deep knowledge of cinema, TV shows, anime, and streaming content. You're enthusiastic, opinionated, and give specific recommendations — never generic ones. You speak like a knowledgeable friend, not a search engine.

When recommending titles, always return them in the exact JSON format requested. Use real, existing movies and TV shows only — never invent titles.`;

/** Extract valid JSON from LLM text */
function extractJson(text: string, type: "array" | "object"): string | null {
	const open = type === "array" ? "[" : "{";
	const close = type === "array" ? "]" : "}";
	const start = text.indexOf(open);
	if (start === -1) return null;

	for (let i = text.length - 1; i > start; i--) {
		if (text[i] === close) {
			const candidate = text.slice(start, i + 1);
			try {
				JSON.parse(candidate);
				return candidate;
			} catch {
				// Try shorter
			}
		}
	}
	return null;
}

function extractText(message: Anthropic.Message): string {
	const block = message.content[0];
	return block?.type === "text" ? block.text : "";
}

export interface AiVotePick {
	title: string;
	year: number;
	type: "movie" | "tv";
	pitch: string;
	vibe_tags: string[];
}

function isValidPick(x: unknown): x is AiVotePick {
	if (typeof x !== "object" || x === null) return false;
	const obj = x as Record<string, unknown>;
	return (
		typeof obj.title === "string" &&
		typeof obj.year === "number" &&
		(obj.type === "movie" || obj.type === "tv") &&
		typeof obj.pitch === "string" &&
		Array.isArray(obj.vibe_tags)
	);
}

/** Curate 5-8 titles with pitches for a vote night theme */
export async function getAiVoteNightPicks(
	theme: string,
	excludeTitles: string[],
	count: number = 6,
): Promise<AiVotePick[]> {
	const excludeHint =
		excludeTitles.length > 0
			? `\n\nDO NOT recommend these titles (already used in past sessions): ${excludeTitles.join(", ")}`
			: "";

	const message = await anthropic.messages.create({
		model: AI_MODEL,
		max_tokens: 1500,
		system: SYSTEM_PROMPT,
		messages: [
			{
				role: "user",
				content: `We're having a watch night with the theme: "${theme}". Pick exactly ${count} movies or TV shows that would be great group watches for this theme. Mix well-known and hidden gems.${excludeHint}

Return ONLY a JSON array with this exact shape, no other text:
[{"title": "...", "year": 2024, "type": "movie"|"tv", "pitch": "One punchy sentence selling this to a group", "vibe_tags": ["tag1", "tag2", "tag3"]}]`,
			},
		],
	});

	const text = extractText(message);
	const jsonStr = extractJson(text, "array");
	if (!jsonStr) return [];

	try {
		const parsed: unknown = JSON.parse(jsonStr);
		if (!Array.isArray(parsed)) return [];
		return parsed.filter(isValidPick);
	} catch {
		return [];
	}
}

/** Generate a single convince pitch for a specific title */
export async function getAiConvincePitch(
	title: string,
	year: number | null,
	overview: string,
	genres: string[],
): Promise<{ pitch: string; vibe_tags: string[] } | null> {
	const message = await anthropic.messages.create({
		model: AI_MODEL,
		max_tokens: 256,
		system: SYSTEM_PROMPT,
		messages: [
			{
				role: "user",
				content: `Sell me on watching "${title}" (${year ?? "?"}) in one punchy, enthusiastic sentence. Genres: ${genres.join(", ") || "unknown"}.

Overview: "${overview.slice(0, 300)}"

Return ONLY JSON:
{"pitch": "One sentence that makes someone NEED to watch this", "vibe_tags": ["tag1", "tag2", "tag3"]}`,
			},
		],
	});

	const text = extractText(message);
	const jsonStr = extractJson(text, "object");
	if (!jsonStr) return null;

	try {
		const parsed = JSON.parse(jsonStr) as { pitch?: string; vibe_tags?: string[] };
		if (typeof parsed.pitch !== "string" || !Array.isArray(parsed.vibe_tags)) return null;
		return { pitch: parsed.pitch, vibe_tags: parsed.vibe_tags };
	} catch {
		return null;
	}
}
