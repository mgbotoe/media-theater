import Link from "next/link";

const MOODS = [
	{ label: "🔥 Adrenaline Rush", query: "adrenaline-rush" },
	{ label: "😂 Need a Laugh", query: "need-a-laugh" },
	{ label: "🧠 Mind-Bending", query: "mind-bending" },
	{ label: "😱 Scare Me", query: "scare-me" },
	{ label: "💕 Romantic", query: "romantic" },
	{ label: "🌌 Epic Adventure", query: "epic-adventure" },
	{ label: "🎭 Deep Drama", query: "deep-drama" },
	{ label: "🎲 Surprise Me", query: "surprise" },
] as const;

/**
 * Mood quick-picks — horizontal strip of mood shortcuts.
 * Links to /mood page with preset mood value.
 */
export function MoodPicks() {
	return (
		<div className="flex flex-wrap justify-center gap-2.5 py-1">
			{MOODS.map((mood) => (
				<Link
					key={mood.query}
					href={mood.query === "surprise" ? "/mood" : `/mood?q=${mood.query}`}
					className="rounded-full border border-white/[0.08] bg-white/[0.04] px-4 py-2 text-[13px] font-medium text-text-secondary transition-all duration-200 hover:border-accent-purple/30 hover:bg-accent-purple/10 hover:text-text-primary"
				>
					{mood.label}
				</Link>
			))}
		</div>
	);
}
