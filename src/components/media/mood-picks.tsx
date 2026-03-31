"use client";

import Link from "next/link";
import { usePreferences } from "@/lib/hooks/use-preferences";

const GENERAL_MOODS = [
	{ label: "🔥 Adrenaline Rush", query: "adrenaline-rush" },
	{ label: "😂 Need a Laugh", query: "need-a-laugh" },
	{ label: "🧠 Mind-Bending", query: "mind-bending" },
	{ label: "😱 Scare Me", query: "scare-me" },
	{ label: "💕 Romantic", query: "romantic" },
	{ label: "🌌 Epic Adventure", query: "epic-adventure" },
	{ label: "🎭 Deep Drama", query: "deep-drama" },
	{ label: "🎲 Surprise Me", query: "surprise" },
] as const;

const ANIME_MOODS = [
	{ label: "⚔️ Shonen", query: "shonen-power-hour" },
	{ label: "🍵 Slice of Life", query: "cozy-slice-of-life" },
	{ label: "🌍 Isekai", query: "isekai-adventure" },
	{ label: "💔 Devastation", query: "emotional-devastation" },
	{ label: "🌀 Mind-Bending", query: "mind-bending-anime" },
] as const;

/**
 * Mood quick-picks — horizontal strip of mood shortcuts.
 * Links to /mood page with preset mood value.
 * Shows personalized greeting when user preferences are available.
 */
export function MoodPicks() {
	const prefs = usePreferences();

	return (
		<div className="space-y-3">
			{prefs?.topGenre && (
				<p className="text-center text-[13px] font-medium text-text-muted">
					Welcome back,{" "}
					<span
						className="font-semibold text-text-secondary"
						style={prefs.genreTint ? { color: prefs.genreTint } : undefined}
					>
						{prefs.topGenre}
					</span>{" "}
					fan — what are you in the mood for?
				</p>
			)}
			<div className="flex flex-wrap justify-center gap-2.5 py-1">
				{GENERAL_MOODS.map((mood) => (
					<Link
						key={mood.query}
						href={mood.query === "surprise" ? "/mood" : `/mood?q=${mood.query}`}
						className="rounded-full rounded-full border border-border bg-surface-secondary px-4 py-2 text-[13px] font-medium text-text-secondary transition-all duration-200 hover:border-accent-purple/30 hover:bg-accent-purple/10 hover:text-text-primary"
					>
						{mood.label}
					</Link>
				))}

				{/* Anime moods — visually distinct */}
				<span className="flex items-center px-1 text-[10px] font-semibold uppercase tracking-widest text-accent-purple">
					Anime
				</span>
				{ANIME_MOODS.map((mood) => (
					<Link
						key={mood.query}
						href={`/mood?q=${mood.query}`}
						className="rounded-full border border-accent-purple/20 bg-accent-purple/10 px-4 py-2 text-[13px] font-medium text-text-secondary transition-all duration-200 hover:border-accent-purple/40 hover:bg-accent-purple/15 hover:text-text-primary"
					>
						{mood.label}
					</Link>
				))}
			</div>
		</div>
	);
}
