import Anthropic from "@anthropic-ai/sdk";
import { VALID_MOODS } from "@/lib/moods";

const anthropic = new Anthropic({
	apiKey: process.env.ANTHROPIC_API_KEY,
});

const SYSTEM_PROMPT = `You are CineVault's AI movie expert. You have deep knowledge of cinema, TV shows, anime, and streaming content. You're enthusiastic, opinionated, and give specific recommendations — never generic ones. You speak like a knowledgeable friend, not a search engine.

When recommending titles, always return them in the exact JSON format requested. Use real, existing movies and TV shows only — never invent titles.`;

function isValidRecommendation(x: unknown): x is AiRecommendation {
	if (typeof x !== "object" || x === null) return false;
	const obj = x as Record<string, unknown>;
	return (
		typeof obj.title === "string" &&
		typeof obj.year === "number" &&
		(obj.type === "movie" || obj.type === "tv") &&
		typeof obj.reason === "string" &&
		Array.isArray(obj.vibe_tags)
	);
}

function isValidRoulettePick(x: unknown): x is AiRoulettePick {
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

function isValidSummary(x: unknown): x is AiSummary {
	if (typeof x !== "object" || x === null) return false;
	const obj = x as Record<string, unknown>;
	return (
		typeof obj.summary === "string" &&
		Array.isArray(obj.vibe_tags) &&
		typeof obj.who_its_for === "string"
	);
}

/** Get AI recommendations based on mood/preferences */
export async function getAiRecommendations(
	mood: string,
	preferences?: { genres?: string[]; type?: "movie" | "tv" | "any" },
): Promise<AiRecommendation[]> {
	const typeHint =
		preferences?.type === "movie"
			? "movies only"
			: preferences?.type === "tv"
				? "TV shows only"
				: "movies and TV shows";
	const genreHint = preferences?.genres?.length
		? `Prefer genres: ${preferences.genres.join(", ")}.`
		: "";

	const message = await anthropic.messages.create({
		model: "claude-sonnet-4-20250514",
		max_tokens: 1024,
		system: SYSTEM_PROMPT,
		messages: [
			{
				role: "user",
				content: `I'm in a "${mood}" mood. Recommend exactly 6 ${typeHint} that match this vibe. ${genreHint}

Return ONLY a JSON array with this exact shape, no other text:
[{"title": "...", "year": 2024, "type": "movie"|"tv", "reason": "One sentence why this fits the mood", "vibe_tags": ["tag1", "tag2", "tag3"]}]`,
			},
		],
	});

	const text = message.content[0].type === "text" ? message.content[0].text : "";
	const jsonMatch = text.match(/\[[\s\S]*\]/);
	if (!jsonMatch) return [];

	try {
		const parsed: unknown = JSON.parse(jsonMatch[0]);
		if (!Array.isArray(parsed)) return [];
		return parsed.filter(isValidRecommendation);
	} catch {
		return [];
	}
}

/** AI picks ONE title and pitches it convincingly */
export async function getAiRoulette(filters?: {
	genre?: string;
	mood?: string;
	type?: "movie" | "tv";
}): Promise<AiRoulettePick | null> {
	const hints: string[] = [];
	if (filters?.mood && VALID_MOODS.has(filters.mood)) hints.push(`Mood: ${filters.mood}`);
	if (filters?.genre) hints.push(`Genre preference: ${filters.genre}`);
	if (filters?.type) hints.push(`Type: ${filters.type === "tv" ? "TV show" : "movie"}`);
	const filterText =
		hints.length > 0
			? `${hints.join(". ")}.`
			: "No preferences — surprise me with something great.";

	const message = await anthropic.messages.create({
		model: "claude-sonnet-4-20250514",
		max_tokens: 512,
		system: SYSTEM_PROMPT,
		messages: [
			{
				role: "user",
				content: `Pick ONE title for me to watch tonight and sell me on it. ${filterText}

Return ONLY JSON with this shape, no other text:
{"title": "...", "year": 2024, "type": "movie"|"tv", "pitch": "2-3 sentences convincing me to watch this RIGHT NOW", "vibe_tags": ["tag1", "tag2", "tag3"]}`,
			},
		],
	});

	const text = message.content[0].type === "text" ? message.content[0].text : "";
	const jsonMatch = text.match(/\{[\s\S]*\}/);
	if (!jsonMatch) return null;

	try {
		const parsed: unknown = JSON.parse(jsonMatch[0]);
		return isValidRoulettePick(parsed) ? parsed : null;
	} catch {
		return null;
	}
}

/** Generate AI summary + vibe tags for a title */
export async function getAiSummary(
	title: string,
	year: number | null,
	overview: string,
	genres: string[],
): Promise<AiSummary | null> {
	const safeOverview = overview.slice(0, 500);

	const message = await anthropic.messages.create({
		model: "claude-sonnet-4-20250514",
		max_tokens: 512,
		system: SYSTEM_PROMPT,
		messages: [
			{
				role: "user",
				content: `Give me a quick, spoiler-free take on "${title}" (${year || "unknown year"}). Genres: ${genres.join(", ") || "unknown"}.

Official overview: "${safeOverview}"

Return ONLY JSON with this shape, no other text:
{"summary": "Your 2-3 sentence take on this title — what makes it worth watching (or not)", "vibe_tags": ["tag1", "tag2", "tag3", "tag4", "tag5"], "who_its_for": "One sentence describing the ideal viewer"}`,
			},
		],
	});

	const text = message.content[0].type === "text" ? message.content[0].text : "";
	const jsonMatch = text.match(/\{[\s\S]*\}/);
	if (!jsonMatch) return null;

	try {
		const parsed: unknown = JSON.parse(jsonMatch[0]);
		return isValidSummary(parsed) ? parsed : null;
	} catch {
		return null;
	}
}

export interface AiRecommendation {
	title: string;
	year: number;
	type: "movie" | "tv";
	reason: string;
	vibe_tags: string[];
}

export interface AiRoulettePick {
	title: string;
	year: number;
	type: "movie" | "tv";
	pitch: string;
	vibe_tags: string[];
}

export interface AiSummary {
	summary: string;
	vibe_tags: string[];
	who_its_for: string;
}
