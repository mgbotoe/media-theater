export const GENERAL_MOODS = [
	{ emoji: "🔥", label: "Adrenaline Rush", value: "adrenaline-rush" },
	{ emoji: "😂", label: "Need a Laugh", value: "need-a-laugh" },
	{ emoji: "😭", label: "Feel-Good Cry", value: "feel-good-cry" },
	{ emoji: "🧠", label: "Mind-Bending", value: "mind-bending" },
	{ emoji: "😱", label: "Scare Me", value: "scare-me" },
	{ emoji: "💕", label: "Romantic", value: "romantic" },
	{ emoji: "🌌", label: "Epic Adventure", value: "epic-adventure" },
	{ emoji: "🕵️", label: "Mystery/Thriller", value: "mystery-thriller" },
	{ emoji: "🎭", label: "Deep Drama", value: "deep-drama" },
	{ emoji: "✨", label: "Feel-Good Vibes", value: "feel-good-vibes" },
	{ emoji: "🌙", label: "Late Night Chill", value: "late-night-chill" },
	{ emoji: "👨‍👩‍👧‍👦", label: "Family Friendly", value: "family-friendly" },
] as const;

export const ANIME_MOOD_LIST = [
	{ emoji: "⚔️", label: "Shonen Power Hour", value: "shonen-power-hour" },
	{ emoji: "🍵", label: "Cozy Slice of Life", value: "cozy-slice-of-life" },
	{ emoji: "🌀", label: "Mind-Bending Anime", value: "mind-bending-anime" },
	{ emoji: "💔", label: "Emotional Devastation", value: "emotional-devastation" },
	{ emoji: "🌍", label: "Isekai Adventure", value: "isekai-adventure" },
] as const;

/** Combined array for validation and iteration */
export const MOODS = [...GENERAL_MOODS, ...ANIME_MOOD_LIST] as const;

export const ANIME_MOODS = new Set([
	"shonen-power-hour",
	"cozy-slice-of-life",
	"mind-bending-anime",
	"emotional-devastation",
	"isekai-adventure",
]);

export type MoodValue = (typeof MOODS)[number]["value"];

export const VALID_MOODS = new Set<string>(MOODS.map((m) => m.value));
