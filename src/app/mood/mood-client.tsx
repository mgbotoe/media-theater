"use client";

import { Dices, Loader2, Sparkles } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { PosterFallback } from "@/components/media/poster-fallback";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScoreRing } from "@/components/ui/score-ring";
import { tmdbPosterUrl } from "@/lib/constants";
import { MOODS } from "@/lib/moods";
import { cn, isValidSlug } from "@/lib/utils";
import type { MediaCard } from "@/types/media";

interface RecommendationCard extends MediaCard {
	reason: string;
	vibe_tags: string[];
}

interface RoulettePick {
	id: string;
	title: string;
	year: number;
	type: "movie" | "tv";
	pitch: string;
	vibe_tags: string[];
	posterPath: string | null;
	score: number | null;
}

export function MoodClient() {
	const [selectedMood, setSelectedMood] = useState<string | null>(null);
	const [recommendations, setRecommendations] = useState<RecommendationCard[]>([]);
	const [roulettePick, setRoulettePick] = useState<RoulettePick | null>(null);
	const [loading, setLoading] = useState(false);
	const [rouletteLoading, setRouletteLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);

	async function handleMoodSelect(mood: string) {
		setSelectedMood(mood);
		setLoading(true);
		setError(null);
		setRoulettePick(null);

		try {
			const res = await fetch("/api/ai/recommend", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ mood }),
			});

			if (!res.ok) throw new Error("Failed to get recommendations");
			const data = await res.json();
			setRecommendations(data.recommendations ?? []);
		} catch {
			setError("Couldn't get recommendations. Try again!");
			setRecommendations([]);
		} finally {
			setLoading(false);
		}
	}

	async function handleRoulette() {
		setRouletteLoading(true);
		setError(null);

		try {
			const res = await fetch("/api/ai/roulette", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ mood: selectedMood }),
			});

			if (!res.ok) throw new Error("Failed to get pick");
			const data = await res.json();
			setRoulettePick(data.pick ?? null);
		} catch {
			setError("AI couldn't pick a title. Try again!");
		} finally {
			setRouletteLoading(false);
		}
	}

	return (
		<div className="mx-auto max-w-7xl px-4 py-6 md:px-8">
			{/* Header */}
			<div className="mb-8 text-center">
				<Sparkles className="mx-auto mb-3 h-8 w-8 text-accent-purple" />
				<h1 className="font-heading text-3xl font-bold text-text-primary">
					What&apos;s your mood?
				</h1>
				<p className="mt-2 text-text-secondary">
					Pick a vibe and let AI find the perfect watch for you
				</p>
			</div>

			{/* Mood grid */}
			<div className="mx-auto mb-8 grid max-w-3xl grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
				{MOODS.map((mood) => (
					<button
						key={mood.value}
						type="button"
						onClick={() => handleMoodSelect(mood.value)}
						className={cn(
							"flex flex-col items-center gap-1.5 rounded-xl border p-3 transition-all hover:scale-105",
							selectedMood === mood.value
								? "border-accent-purple bg-accent-purple/10 shadow-md"
								: "border-border bg-surface hover:border-border-hover",
						)}
					>
						<span className="text-2xl">{mood.emoji}</span>
						<span className="text-[11px] font-medium leading-tight text-text-primary">
							{mood.label}
						</span>
					</button>
				))}
			</div>

			{/* Roulette button */}
			<div className="mb-8 text-center">
				<Button variant="secondary" size="lg" onClick={handleRoulette} disabled={rouletteLoading}>
					{rouletteLoading ? (
						<Loader2 className="h-5 w-5 animate-spin" />
					) : (
						<Dices className="h-5 w-5" />
					)}
					Just Pick For Me
				</Button>
			</div>

			{/* Error */}
			{error && <p className="mb-6 text-center text-sm text-accent-red">{error}</p>}

			{/* Roulette pick */}
			{roulettePick && (
				<div className="mx-auto mb-10 max-w-2xl">
					<h2 className="mb-4 text-center font-heading text-xl font-bold text-accent-gold">
						🎰 Tonight&apos;s Pick
					</h2>
					<Link
						href={`/title/${roulettePick.id}`}
						className="group flex gap-5 rounded-xl border border-accent-gold/30 bg-surface p-5 transition-all hover:border-accent-gold/60 hover:shadow-lg"
					>
						<div className="relative w-[120px] flex-shrink-0 overflow-hidden rounded-lg">
							{roulettePick.posterPath ? (
								<Image
									src={tmdbPosterUrl(roulettePick.posterPath, "md")!}
									alt={roulettePick.title}
									width={120}
									height={180}
									className="w-full"
								/>
							) : (
								<PosterFallback title={roulettePick.title} />
							)}
						</div>
						<div className="flex-1">
							<div className="flex items-start gap-3">
								<div>
									<h3 className="font-heading text-xl font-bold text-text-primary group-hover:text-accent-gold">
										{roulettePick.title}
									</h3>
									<p className="text-sm text-text-muted">
										{roulettePick.year} · {roulettePick.type === "tv" ? "TV Show" : "Movie"}
									</p>
								</div>
								{roulettePick.score && <ScoreRing score={roulettePick.score} size="sm" />}
							</div>
							<p className="mt-3 leading-relaxed text-text-secondary">{roulettePick.pitch}</p>
							<div className="mt-3 flex flex-wrap gap-1.5">
								{roulettePick.vibe_tags.map((tag) => (
									<Badge key={tag} variant="accent">
										{tag}
									</Badge>
								))}
							</div>
						</div>
					</Link>
				</div>
			)}

			{/* Loading */}
			{loading && (
				<div className="flex flex-col items-center gap-3 py-12">
					<Loader2 className="h-8 w-8 animate-spin text-accent-purple" />
					<p className="text-sm text-text-muted">AI is thinking about your mood...</p>
				</div>
			)}

			{/* Recommendations */}
			{!loading && recommendations.length > 0 && (
				<div>
					<h2 className="mb-4 font-heading text-xl font-bold text-text-primary">
						Recommended for your mood
					</h2>
					<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
						{recommendations.map((rec) => (
							<RecCard key={rec.id} rec={rec} />
						))}
					</div>
				</div>
			)}
		</div>
	);
}

function RecCard({ rec }: { rec: RecommendationCard }) {
	const posterUrl = tmdbPosterUrl(rec.posterPath, "md");
	const cardClass =
		"group flex gap-4 rounded-xl border border-border bg-surface p-4 transition-all hover:border-border-hover hover:shadow-md";

	const inner = (
		<>
			<div className="relative w-[80px] flex-shrink-0 overflow-hidden rounded-lg">
				{posterUrl ? (
					<Image src={posterUrl} alt={rec.title} width={80} height={120} className="w-full" />
				) : (
					<PosterFallback title={rec.title} />
				)}
			</div>
			<div className="flex-1">
				<h3 className="font-heading text-sm font-bold text-text-primary group-hover:text-accent-purple">
					{rec.title}
				</h3>
				<p className="text-xs text-text-muted">
					{rec.year} · {rec.mediaType === "tv" ? "TV Show" : "Movie"}
				</p>
				<p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-text-secondary">
					{rec.reason}
				</p>
				<div className="mt-2 flex flex-wrap gap-1">
					{rec.vibe_tags.slice(0, 3).map((tag) => (
						<Badge key={tag} variant="accent" className="text-[10px]">
							{tag}
						</Badge>
					))}
				</div>
			</div>
		</>
	);

	const hasLink = isValidSlug(rec.id);
	if (hasLink) {
		return (
			<Link href={`/title/${rec.id}`} className={cardClass}>
				{inner}
			</Link>
		);
	}
	return <div className={cardClass}>{inner}</div>;
}
