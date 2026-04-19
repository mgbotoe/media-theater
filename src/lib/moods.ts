export const GENERAL_MOODS = [
	{
		emoji: "🔥",
		label: "Adrenaline Rush",
		value: "adrenaline-rush",
		sub: "kinetic · loud · body",
		hue: 28,
		examples: ["Mad Max: Fury Road", "Sicario"],
	},
	{
		emoji: "😂",
		label: "Need a Laugh",
		value: "need-a-laugh",
		sub: "sharp · dry · warm",
		hue: 48,
		examples: ["The Big Lebowski", "Palm Springs"],
	},
	{
		emoji: "😭",
		label: "Feel-Good Cry",
		value: "feel-good-cry",
		sub: "earned · lifted",
		hue: 80,
		examples: ["Inside Out", "Aftersun"],
	},
	{
		emoji: "🧠",
		label: "Mind-Bending",
		value: "mind-bending",
		sub: "puzzle · recursive",
		hue: 280,
		examples: ["Primer", "Arrival"],
	},
	{
		emoji: "😱",
		label: "Scare Me",
		value: "scare-me",
		sub: "dread · slow-build",
		hue: 340,
		examples: ["Hereditary", "The Witch"],
	},
	{
		emoji: "💕",
		label: "Romantic",
		value: "romantic",
		sub: "longing · ache",
		hue: 340,
		examples: ["In the Mood for Love", "Past Lives"],
	},
	{
		emoji: "🌌",
		label: "Epic Adventure",
		value: "epic-adventure",
		sub: "vast · heroic · mythic",
		hue: 30,
		examples: ["Dune", "LoTR"],
	},
	{
		emoji: "🕵️",
		label: "Mystery/Thriller",
		value: "mystery-thriller",
		sub: "shadowed · unfolding",
		hue: 200,
		examples: ["Se7en", "Zodiac"],
	},
	{
		emoji: "🎭",
		label: "Deep Drama",
		value: "deep-drama",
		sub: "character · weight",
		hue: 10,
		examples: ["Manchester by the Sea", "There Will Be Blood"],
	},
	{
		emoji: "✨",
		label: "Feel-Good Vibes",
		value: "feel-good-vibes",
		sub: "bright · kind · gentle",
		hue: 140,
		examples: ["Chef", "The Holdovers"],
	},
	{
		emoji: "🌙",
		label: "Late Night Chill",
		value: "late-night-chill",
		sub: "quiet · patient · ambient",
		hue: 240,
		examples: ["Paterson", "Columbus"],
	},
	{
		emoji: "👨‍👩‍👧‍👦",
		label: "Family Friendly",
		value: "family-friendly",
		sub: "all-ages · wide appeal",
		hue: 180,
		examples: ["Paddington", "Studio Ghibli"],
	},
] as const;

export const ANIME_MOOD_LIST = [
	{
		emoji: "⚔️",
		label: "Shonen Power Hour",
		value: "shonen-power-hour",
		sub: "power · heart · ascension",
		hue: 20,
		examples: ["Attack on Titan", "Jujutsu Kaisen"],
	},
	{
		emoji: "🍵",
		label: "Cozy Slice of Life",
		value: "cozy-slice-of-life",
		sub: "warm · slow · food",
		hue: 180,
		examples: ["Frieren", "A Place Further than the Universe"],
	},
	{
		emoji: "🌀",
		label: "Mind-Bending Anime",
		value: "mind-bending-anime",
		sub: "recursive · dreamlike",
		hue: 260,
		examples: ["Serial Experiments Lain", "Paprika"],
	},
	{
		emoji: "💔",
		label: "Emotional Devastation",
		value: "emotional-devastation",
		sub: "heartbreak · weight",
		hue: 300,
		examples: ["Grave of the Fireflies", "Clannad"],
	},
	{
		emoji: "🌍",
		label: "Isekai Adventure",
		value: "isekai-adventure",
		sub: "elsewhere · quest",
		hue: 160,
		examples: ["Re:Zero", "Mushoku Tensei"],
	},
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
