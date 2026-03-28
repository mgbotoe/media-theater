export const EMOJI_RATINGS = [
	{ emoji: "\u{1F929}", label: "Masterpiece", score: 10 },
	{ emoji: "\u{1F60D}", label: "Loved it", score: 8 },
	{ emoji: "\u{1F60A}", label: "Enjoyed it", score: 7 },
	{ emoji: "\u{1F610}", label: "It was okay", score: 5 },
	{ emoji: "\u{1F634}", label: "Boring", score: 3 },
	{ emoji: "\u{1F624}", label: "Disliked it", score: 2 },
] as const;

export const EMOJI_LABELS: Record<string, string> = Object.fromEntries(
	EMOJI_RATINGS.map((r) => [r.emoji, r.label]),
);

export const EMOJI_SCORES: Record<string, number> = Object.fromEntries(
	EMOJI_RATINGS.map((r) => [r.emoji, r.score]),
);

export const DEFAULT_IMPORT_RATING = "\u{1F60A}";
