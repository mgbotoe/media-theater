import Anthropic from "@anthropic-ai/sdk";
import { AI_MODEL } from "@/lib/config";
import { ANIME_MOODS, VALID_MOODS } from "@/lib/moods";

const anthropic = new Anthropic({
	apiKey: process.env.ANTHROPIC_API_KEY,
	timeout: 25_000, // 25s — leave headroom for serverless function timeout
});

/** Extract valid JSON from LLM text, handling trailing text after the JSON block. */
function extractJson(text: string, type: "array" | "object"): string | null {
	const open = type === "array" ? "[" : "{";
	const close = type === "array" ? "]" : "}";
	const start = text.indexOf(open);
	if (start === -1) return null;

	// Scan from right, trying each closing bracket until JSON.parse succeeds
	for (let i = text.length - 1; i > start; i--) {
		if (text[i] === close) {
			const candidate = text.slice(start, i + 1);
			try {
				JSON.parse(candidate);
				return candidate;
			} catch {
				// Try shorter substring
			}
		}
	}
	return null;
}

/** Safely extract text from an Anthropic message response */
function extractText(message: Anthropic.Message): string {
	const block = message.content[0];
	return block?.type === "text" ? block.text : "";
}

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
	const isAnimeMood = ANIME_MOODS.has(mood);
	const typeHint = isAnimeMood
		? "anime (Japanese animation) movies and TV shows"
		: preferences?.type === "movie"
			? "movies only"
			: preferences?.type === "tv"
				? "TV shows only"
				: "movies and TV shows";
	const genreHint = preferences?.genres?.length
		? `Prefer genres: ${preferences.genres.join(", ")}.`
		: "";
	const animeHint = isAnimeMood
		? " Only recommend anime (Japanese animated titles). No live-action."
		: "";

	const message = await anthropic.messages.create({
		model: AI_MODEL,
		max_tokens: 1024,
		system: SYSTEM_PROMPT,
		messages: [
			{
				role: "user",
				content: `I'm in a "${mood}" mood. Recommend exactly 6 ${typeHint} that match this vibe. ${genreHint}${animeHint}

Return ONLY a JSON array with this exact shape, no other text:
[{"title": "...", "year": 2024, "type": "movie"|"tv", "reason": "One sentence why this fits the mood", "vibe_tags": ["tag1", "tag2", "tag3"]}]`,
			},
		],
	});

	const text = extractText(message);
	const jsonStr = extractJson(text, "array");
	if (!jsonStr) return [];

	try {
		const parsed: unknown = JSON.parse(jsonStr);
		if (!Array.isArray(parsed)) return [];
		return parsed.filter(isValidRecommendation);
	} catch {
		return [];
	}
}

/** AI picks ONE title and pitches it convincingly */
/** Random anchors to steer roulette picks away from the same popular titles */
const ROULETTE_ANCHORS = {
	decades: ["1970s", "1980s", "1990s", "2000s", "2010s", "2020s"],
	origins: [
		"Hollywood",
		"British",
		"French",
		"Korean",
		"Japanese",
		"Scandinavian",
		"Spanish",
		"German",
		"Australian",
		"Indian",
		"Canadian",
		"Latin American",
		"Italian",
	],
	vibes: [
		"a cult classic",
		"an underrated gem",
		"a critically acclaimed favorite",
		"a hidden gem most people missed",
		"something with a twist ending",
		"a visually stunning pick",
		"something with an incredible soundtrack",
		"a slow burn that pays off",
		"something surprisingly emotional",
		"a wild ride from start to finish",
	],
};

function getRouletteAnchor(): string {
	const pick = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
	const decade = pick(ROULETTE_ANCHORS.decades);
	const origin = pick(ROULETTE_ANCHORS.origins);
	const vibe = pick(ROULETTE_ANCHORS.vibes);
	// Use 2 of 3 anchors randomly so the constraint isn't too narrow
	const anchors = [
		`from the ${decade}`,
		`${origin} cinema/TV`,
		`something that feels like ${vibe}`,
	];
	const shuffled = anchors.sort(() => Math.random() - 0.5).slice(0, 2);
	return `Lean toward ${shuffled.join(" or ")}. Avoid obvious mainstream blockbusters everyone has seen.`;
}

export async function getAiRoulette(filters?: {
	genre?: string;
	mood?: string;
	type?: "movie" | "tv";
	dubOnly?: boolean;
}): Promise<AiRoulettePick | null> {
	const hints: string[] = [];
	const isAnimeMood = filters?.mood ? ANIME_MOODS.has(filters.mood) : false;
	if (filters?.mood && VALID_MOODS.has(filters.mood)) hints.push(`Mood: ${filters.mood}`);
	if (filters?.genre) hints.push(`Genre preference: ${filters.genre}`);
	if (filters?.type) hints.push(`Type: ${filters.type === "tv" ? "TV show" : "movie"}`);
	if (isAnimeMood) hints.push("Only recommend anime (Japanese animated titles)");
	if (filters?.dubOnly) hints.push("Only recommend anime with official English dubs");
	const filterText =
		hints.length > 0
			? `${hints.join(". ")}.`
			: "No preferences — surprise me with something great.";

	const anchor = getRouletteAnchor();

	const message = await anthropic.messages.create({
		model: AI_MODEL,
		max_tokens: 512,
		temperature: 0.9,
		system: SYSTEM_PROMPT,
		messages: [
			{
				role: "user",
				content: `Pick ONE title for me to watch tonight and sell me on it. ${filterText}

${anchor}

Return ONLY JSON with this shape, no other text:
{"title": "...", "year": 2024, "type": "movie"|"tv", "pitch": "2-3 sentences convincing me to watch this RIGHT NOW", "vibe_tags": ["tag1", "tag2", "tag3"]}`,
			},
		],
	});

	const text = extractText(message);
	const jsonStr = extractJson(text, "object");
	if (!jsonStr) return null;

	try {
		const parsed: unknown = JSON.parse(jsonStr);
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
		model: AI_MODEL,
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

	const text = extractText(message);
	const jsonStr = extractJson(text, "object");
	if (!jsonStr) return null;

	try {
		const parsed: unknown = JSON.parse(jsonStr);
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

export interface AiWatchlistSection {
	name: string;
	emoji: string;
	description: string;
	titles: string[];
}

function isValidWatchlistSection(x: unknown): x is AiWatchlistSection {
	if (typeof x !== "object" || x === null) return false;
	const obj = x as Record<string, unknown>;
	return (
		typeof obj.name === "string" &&
		typeof obj.emoji === "string" &&
		typeof obj.description === "string" &&
		Array.isArray(obj.titles) &&
		obj.titles.every((t: unknown) => typeof t === "string")
	);
}

/** Organize watchlist titles into smart sections */
export async function getAiWatchlistOrganization(
	titles: { title: string; year: number | null; type: "movie" | "tv" }[],
	watchedTitles?: string[],
): Promise<AiWatchlistSection[]> {
	const titleList = titles.map((t) => `- ${t.title} (${t.year ?? "?"}, ${t.type})`).join("\n");

	const watchedHint = watchedTitles?.length
		? `\n\nThe user has already watched: ${watchedTitles.slice(0, 30).join(", ")}. Factor this into your recommendations.`
		: "";

	// Time-aware context for smarter sections
	const now = new Date();
	const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
	const months = [
		"January",
		"February",
		"March",
		"April",
		"May",
		"June",
		"July",
		"August",
		"September",
		"October",
		"November",
		"December",
	];
	const dayName = days[now.getDay()];
	const monthName = months[now.getMonth()];
	const hour = now.getHours();
	const timeOfDay =
		hour < 12 ? "morning" : hour < 17 ? "afternoon" : hour < 21 ? "evening" : "late night";
	const isWeekend = now.getDay() === 0 || now.getDay() === 5 || now.getDay() === 6;
	const season =
		now.getMonth() <= 1 || now.getMonth() === 11
			? "winter"
			: now.getMonth() <= 4
				? "spring"
				: now.getMonth() <= 7
					? "summer"
					: "fall";

	const message = await anthropic.messages.create({
		model: AI_MODEL,
		max_tokens: 1500,
		system: SYSTEM_PROMPT,
		messages: [
			{
				role: "user",
				content: `Organize this watchlist into 4-6 smart sections to help the user decide what to watch RIGHT NOW. Each section should have a creative name, emoji, short description, and 3-8 titles from the list.

Context: It's ${dayName} ${timeOfDay} in ${monthName} (${season}). ${isWeekend ? "It's the weekend!" : "It's a weekday."} Use this to make sections feel timely and relevant.

CRITICAL: In the "titles" array, use the EXACT title strings from the watchlist below. Do not modify, shorten, or rephrase any title. Copy them exactly as written. Each title should appear in only ONE section.

Section ideas (pick what fits — be creative, don't use all of these):
- "${dayName} Night Picks" or "Perfect for Tonight"
- "Date Night" (romantic, crowd-pleasers, visually stunning)
- "Quick Watch" (movies under 2 hours for a weeknight)
- "${isWeekend ? "Weekend Binge" : "Save for the Weekend"}" (series, long movies)
- "${season === "winter" ? "Cozy Winter Watches" : season === "summer" ? "Summer Blockbusters" : `${season.charAt(0).toUpperCase() + season.slice(1)} Vibes`}"
- "Late Night Thrills" (if it's evening/night — darker, intense picks)
- "Feel-Good Escape" (lighthearted, uplifting)
- "Critically Acclaimed" (award-winners, prestige)
- "Hidden in Your List" (older additions worth rediscovering)
- "Based on What You've Loved"

Don't force sections that don't fit. Be creative with names — make them feel personal and timely.

Watchlist:
${titleList}${watchedHint}

Return ONLY a JSON array:
[{"name": "Section Name", "emoji": "🎬", "description": "One sentence about this section", "titles": ["Exact Title From List", "Another Exact Title"]}]`,
			},
		],
	});

	const text = extractText(message);
	const jsonStr = extractJson(text, "array");
	if (!jsonStr) return [];

	try {
		const parsed: unknown = JSON.parse(jsonStr);
		if (!Array.isArray(parsed)) return [];
		return parsed.filter(isValidWatchlistSection);
	} catch {
		return [];
	}
}

export interface AiYearReview {
	personality_type: string;
	one_liner: string;
	deep_read: string;
	superlatives: string[];
	prediction: string;
	/** @deprecated kept for backward compat with cached reviews */
	narrative?: string;
	/** @deprecated kept for backward compat with cached reviews */
	fun_facts?: string[];
}

const YEAR_REVIEW_ARCHETYPES = [
	"The Auteur Chaser",
	"The Binge Machine",
	"The Genre Wanderer",
	"The Comfort Rewatcher",
	"The Midnight Philosopher",
	"The Prestige Seeker",
	"The Cult Classic Hunter",
	"The Global Explorer",
	"The Nostalgic",
	"The Completionist",
];

function isValidYearReview(x: unknown): x is AiYearReview {
	if (typeof x !== "object" || x === null) return false;
	const obj = x as Record<string, unknown>;
	// Support both old format (narrative + fun_facts) and new format
	const hasOld = typeof obj.narrative === "string" && Array.isArray(obj.fun_facts);
	const hasNew =
		typeof obj.one_liner === "string" &&
		typeof obj.deep_read === "string" &&
		Array.isArray(obj.superlatives);
	return typeof obj.personality_type === "string" && (hasOld || hasNew);
}

export interface YearReviewInput {
	totalWatched: number;
	movies: number;
	tvShows: number;
	totalHours: number;
	topGenres: string[];
	topDirectors: string[];
	topRated: string[];
	hiddenGems: string[];
	ratingBreakdown: string;
	decadeTop: string;
	countries: string[];
	peakMonth: string;
	movieTvSplit: string;
	avgRating: string;
}

/** Generate AI year-in-review based on rich diary data */
export async function getAiYearReview(data: YearReviewInput): Promise<AiYearReview | null> {
	const message = await anthropic.messages.create({
		model: AI_MODEL,
		max_tokens: 1024,
		system: `You are a film critic writing a personal viewing profile. Be specific — reference actual titles by name. Have opinions. Mild roasting is encouraged. Never use these words: "impressive", "eclectic taste", "quite the cinephile", "fascinating journey", "diverse palette."`,
		messages: [
			{
				role: "user",
				content: `Write a Year in Review personality profile based on this data:

STATS:
- Total: ${data.totalWatched} titles (${data.movies} movies, ${data.tvShows} TV), ${data.totalHours} hours
- Top genres: ${data.topGenres.join(", ") || "varied"}
- Top directors: ${data.topDirectors.join(", ") || "none standout"}
- Highest rated: ${data.topRated.join(", ") || "none yet"}
- Hidden gems (loved but underrated): ${data.hiddenGems.join(", ") || "none"}
- Rating breakdown: ${data.ratingBreakdown}
- Decade preference: ${data.decadeTop || "mixed"}
- Countries: ${data.countries.join(", ") || "mostly domestic"}
- Peak month: ${data.peakMonth || "steady"}
- Movie vs TV split: ${data.movieTvSplit}
- Rating tendency: ${data.avgRating}

ARCHETYPES (pick the best match): ${YEAR_REVIEW_ARCHETYPES.join(", ")}

Return ONLY JSON with these exact fields:
{
  "personality_type": "One of the archetypes above that best fits",
  "one_liner": "A single shareable sentence capturing their viewing personality",
  "deep_read": "2-3 sentences of genuine insight about their patterns. Reference specific titles. Have an opinion.",
  "superlatives": ["Award 1 (e.g. 'Most Likely to Start a Series at 2am')", "Award 2", "Award 3"],
  "prediction": "One sentence predicting what they'll watch next based on trends"
}`,
			},
		],
	});

	const text = extractText(message);
	const jsonStr = extractJson(text, "object");
	if (!jsonStr) return null;

	try {
		const parsed: unknown = JSON.parse(jsonStr);
		return isValidYearReview(parsed) ? parsed : null;
	} catch {
		return null;
	}
}
