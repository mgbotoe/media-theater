"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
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
	const [mounted, setMounted] = useState(false);
	const prefs = usePreferences();

	// Gate personalized greeting on client mount — usePreferences reads localStorage
	// in its useState initializer, which produces null on server but cached data on
	// client, causing a hydration mismatch. Suppress until after mount.
	useEffect(() => setMounted(true), []);

	return (
		<div className="space-y-3">
			{mounted && prefs?.topGenre && (
				<p className="text-center text-[13px] font-medium text-ink-faint">
					Welcome back,{" "}
					<span
						className="font-medium text-ink-dim"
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
						className="rounded-[2px] border border-rule bg-panel px-4 py-2 text-[13px] font-medium text-ink-dim transition-all duration-200 hover:border-brand/30 hover:bg-brand/10 hover:text-ink"
					>
						{mood.label}
					</Link>
				))}

				{/* Anime moods — visually distinct */}
				<span className="flex items-center px-1 text-[10px] font-semibold uppercase tracking-widest text-brand-ink">
					Anime
				</span>
				{ANIME_MOODS.map((mood) => (
					<Link
						key={mood.query}
						href={`/mood?q=${mood.query}`}
						className="rounded-[2px] border border-brand/20 bg-brand/10 px-4 py-2 text-[13px] font-medium text-ink-dim transition-all duration-200 hover:border-brand/40 hover:bg-brand/15 hover:text-ink"
					>
						{mood.label}
					</Link>
				))}
			</div>
		</div>
	);
}
