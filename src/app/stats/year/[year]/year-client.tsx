"use client";

import { ChevronLeft, ChevronRight, Clock, Film, Play, Star, Tv } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { EnrichedDiaryEntry } from "@/app/api/stats/enrich/route";
import { tmdbBackdropUrl, tmdbPosterUrl } from "@/lib/constants";
import { useDiary } from "@/lib/hooks/use-diary";
import { EMOJI_RATINGS, EMOJI_SCORES } from "@/lib/ratings";
import { AiReview } from "../../year-review/ai-review";
import { MediaSection } from "./media-section";

interface YearReviewClientProps {
	year: number;
}

export function YearReviewClient({ year }: YearReviewClientProps) {
	const { entries, loaded } = useDiary();
	const [enrichedData, setEnrichedData] = useState<EnrichedDiaryEntry[]>([]);

	const yearEntries = useMemo(
		() => (loaded ? entries.filter((e) => new Date(e.watchedAt).getFullYear() === year) : []),
		[entries, loaded, year],
	);

	useEffect(() => {
		if (yearEntries.length === 0) return;
		async function fetchEnriched() {
			try {
				const res = await fetch("/api/stats/enrich", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({
						titleIds: yearEntries.slice(0, 50).map((e) => e.titleId),
					}),
				});
				if (res.ok) {
					const data: { entries: EnrichedDiaryEntry[] } = await res.json();
					setEnrichedData(data.entries);
				}
			} catch {
				// silent
			}
		}
		fetchEnriched();
	}, [yearEntries]);

	// Compute all stats
	const stats = useMemo(() => {
		if (yearEntries.length === 0) return null;

		const enrichedMap = new Map<string, EnrichedDiaryEntry>();
		for (const e of enrichedData) enrichedMap.set(e.titleId, e);

		const sorted = [...yearEntries].sort(
			(a, b) => new Date(a.watchedAt).getTime() - new Date(b.watchedAt).getTime(),
		);
		const firstWatch = sorted[0] ?? null;
		const lastWatch = sorted.length > 1 ? sorted[sorted.length - 1] : null;

		const tvEntries = yearEntries.filter((e) => e.mediaType === "tv");
		const movieEntries = yearEntries.filter((e) => e.mediaType === "movie");

		let totalRuntime = 0;
		for (const [, enriched] of enrichedMap) {
			if (enriched.runtime) totalRuntime += enriched.runtime;
		}

		// Rating stats
		const ratedEntries = yearEntries.filter((e) => EMOJI_SCORES[e.rating]);
		const avgRating =
			ratedEntries.length > 0
				? ratedEntries.reduce((sum, e) => sum + (EMOJI_SCORES[e.rating] ?? 0), 0) /
					ratedEntries.length
				: 0;

		// Top title for hero backdrop
		const titleCounts = new Map<string, { entry: (typeof yearEntries)[0]; count: number }>();
		for (const e of yearEntries) {
			const existing = titleCounts.get(e.titleId);
			if (existing) existing.count++;
			else titleCounts.set(e.titleId, { entry: e, count: 1 });
		}
		const topTitle = [...titleCounts.values()].sort((a, b) => b.count - a.count)[0]?.entry;

		return {
			totalPlays: yearEntries.length,
			totalHours: Math.round(totalRuntime / 60),
			totalMovies: movieEntries.length,
			totalTv: tvEntries.length,
			tvShowCount: new Set(tvEntries.map((e) => e.titleId)).size,
			movieCount: new Set(movieEntries.map((e) => e.titleId)).size,
			firstWatch,
			lastWatch,
			tvEntries,
			movieEntries,
			enrichedMap,
			avgRating,
			topBackdrop: topTitle?.posterPath ? tmdbBackdropUrl(topTitle.posterPath, "original") : null,
			topGenreNames: getTopGenres(enrichedMap, 5),
			topRatedTitles: ratedEntries
				.sort((a, b) => (EMOJI_SCORES[b.rating] ?? 0) - (EMOJI_SCORES[a.rating] ?? 0))
				.slice(0, 5)
				.map((e) => e.title),
		};
	}, [yearEntries, enrichedData]);

	if (!loaded) {
		return (
			<div className="flex min-h-screen items-center justify-center">
				<p className="text-text-muted">Loading...</p>
			</div>
		);
	}

	if (!stats || yearEntries.length === 0) {
		return (
			<div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
				<p className="font-heading text-6xl font-bold text-text-muted/20">{year}</p>
				<p className="text-text-muted">No data for this year yet.</p>
				<Link href="/stats" className="text-sm text-accent-purple hover:underline">
					Back to Stats
				</Link>
			</div>
		);
	}

	const firstPoster = stats.firstWatch ? tmdbPosterUrl(stats.firstWatch.posterPath, "md") : null;
	const lastPoster = stats.lastWatch ? tmdbPosterUrl(stats.lastWatch.posterPath, "md") : null;

	return (
		<div className="pb-20">
			{/* Hero — full bleed backdrop with giant year */}
			<div className="relative mb-16 w-full overflow-hidden">
				<div className="relative min-h-[50vh] sm:min-h-[60vh]">
					{stats.topBackdrop && (
						<Image
							src={stats.topBackdrop}
							alt={`${year} Year in Review`}
							fill
							className="object-cover object-top"
							priority
						/>
					)}
					<div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-background/30" />
					<div className="absolute inset-0 bg-gradient-to-r from-background/80 via-transparent to-transparent" />
				</div>

				<div className="absolute bottom-0 left-0 right-0 px-4 pb-10 md:px-8">
					<div className="mx-auto max-w-7xl">
						{/* Year navigation */}
						<div className="mb-4 flex items-center gap-3">
							<Link
								href={`/stats/year/${year - 1}`}
								className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white/60 transition-colors hover:bg-white/20 hover:text-white"
							>
								<ChevronLeft className="h-4 w-4" />
							</Link>
							<Link
								href={`/stats/year/${year + 1}`}
								className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white/60 transition-colors hover:bg-white/20 hover:text-white"
							>
								<ChevronRight className="h-4 w-4" />
							</Link>
						</div>

						<h1
							className="font-heading font-bold text-white"
							style={{
								fontSize: "clamp(5rem, 12vw, 10rem)",
								lineHeight: 1,
								letterSpacing: "-0.04em",
								opacity: 0.9,
							}}
						>
							{year}
						</h1>
						<p className="mt-2 text-lg font-light text-white/60">Year in Review</p>
					</div>
				</div>
			</div>

			<div className="mx-auto max-w-7xl px-4 md:px-8">
				{/* Stat ticker */}
				<div className="mb-20 flex flex-wrap items-center gap-x-8 gap-y-3 border-b border-border/20 pb-6">
					<div className="flex items-center gap-2">
						<Play className="h-4 w-4 text-accent-purple" />
						<span className="font-heading text-2xl font-bold text-text-primary">
							{stats.totalPlays.toLocaleString()}
						</span>
						<span className="text-sm font-light text-text-muted">plays</span>
					</div>
					<div className="flex items-center gap-2">
						<Clock className="h-4 w-4 text-accent-gold" />
						<span className="font-heading text-2xl font-bold text-text-primary">
							{stats.totalHours.toLocaleString()}
						</span>
						<span className="text-sm font-light text-text-muted">hours</span>
					</div>
					<div className="flex items-center gap-2">
						<Film className="h-4 w-4 text-accent-red" />
						<span className="font-heading text-2xl font-bold text-text-primary">
							{stats.movieCount}
						</span>
						<span className="text-sm font-light text-text-muted">movies</span>
					</div>
					<div className="flex items-center gap-2">
						<Tv className="h-4 w-4 text-accent-teal" />
						<span className="font-heading text-2xl font-bold text-text-primary">
							{stats.tvShowCount}
						</span>
						<span className="text-sm font-light text-text-muted">shows</span>
					</div>
					{stats.avgRating > 0 && (
						<div className="flex items-center gap-2">
							<Star className="h-4 w-4 text-accent-gold" />
							<span className="font-heading text-2xl font-bold text-text-primary">
								{stats.avgRating.toFixed(1)}
							</span>
							<span className="text-sm font-light text-text-muted">avg rating</span>
						</div>
					)}
				</div>

				{/* First Watch */}
				{stats.firstWatch && (
					<section className="mb-20">
						<p className="mb-4 text-xs font-bold uppercase tracking-widest text-accent-teal">
							First Play of {year}
						</p>
						<Link
							href={`/title/${stats.firstWatch.titleId}`}
							className="group flex items-center gap-6"
						>
							{firstPoster && (
								<Image
									src={firstPoster}
									alt={stats.firstWatch.title}
									width={120}
									height={180}
									className="rounded-xl shadow-lg transition-transform group-hover:scale-105"
								/>
							)}
							<div>
								<p className="font-heading text-2xl font-bold text-text-primary group-hover:text-accent-teal">
									{stats.firstWatch.title}
								</p>
								<p className="mt-1 text-sm font-light text-text-muted">
									{new Date(stats.firstWatch.watchedAt).toLocaleDateString("en-US", {
										month: "long",
										day: "numeric",
									})}
									{" at "}
									{new Date(stats.firstWatch.watchedAt).toLocaleTimeString("en-US", {
										hour: "numeric",
										minute: "2-digit",
									})}
								</p>
								{stats.firstWatch.rating && (
									<span className="mt-2 inline-block text-2xl">{stats.firstWatch.rating}</span>
								)}
							</div>
						</Link>
					</section>
				)}

				{/* TV Shows Section */}
				{stats.tvEntries.length > 0 && (
					<MediaSection
						label={`${stats.tvShowCount} TV Shows`}
						accentColor="#14B8A6"
						entries={stats.tvEntries}
						enrichedMap={stats.enrichedMap}
						year={year}
					/>
				)}

				{/* Movies Section */}
				{stats.movieEntries.length > 0 && (
					<MediaSection
						label={`${stats.movieCount} Movies`}
						accentColor="#EF4444"
						entries={stats.movieEntries}
						enrichedMap={stats.enrichedMap}
						year={year}
					/>
				)}

				{/* Last Watch */}
				{stats.lastWatch && (
					<section className="mb-20">
						<p className="mb-4 text-xs font-bold uppercase tracking-widest text-accent-gold">
							Last Play of {year}
						</p>
						<Link
							href={`/title/${stats.lastWatch.titleId}`}
							className="group flex items-center gap-6"
						>
							{lastPoster && (
								<Image
									src={lastPoster}
									alt={stats.lastWatch.title}
									width={120}
									height={180}
									className="rounded-xl shadow-lg transition-transform group-hover:scale-105"
								/>
							)}
							<div>
								<p className="font-heading text-2xl font-bold text-text-primary group-hover:text-accent-gold">
									{stats.lastWatch.title}
								</p>
								<p className="mt-1 text-sm font-light text-text-muted">
									{new Date(stats.lastWatch.watchedAt).toLocaleDateString("en-US", {
										month: "long",
										day: "numeric",
									})}
									{" at "}
									{new Date(stats.lastWatch.watchedAt).toLocaleTimeString("en-US", {
										hour: "numeric",
										minute: "2-digit",
									})}
								</p>
								{stats.lastWatch.rating && (
									<span className="mt-2 inline-block text-2xl">{stats.lastWatch.rating}</span>
								)}
							</div>
						</Link>
					</section>
				)}

				{/* AI Review */}
				<AiReview
					year={year}
					totalWatched={stats.totalPlays}
					movies={stats.totalMovies}
					tvShows={stats.totalTv}
					topGenres={stats.topGenreNames}
					topRated={stats.topRatedTitles}
					avgRating={
						stats.avgRating >= 8 ? "enthusiastic" : stats.avgRating >= 6 ? "moderate" : "critical"
					}
				/>
			</div>
		</div>
	);
}

function getTopGenres(enrichedMap: Map<string, EnrichedDiaryEntry>, count: number): string[] {
	const genreCounts = new Map<string, number>();
	for (const [, e] of enrichedMap) {
		for (const g of e.genres) genreCounts.set(g, (genreCounts.get(g) ?? 0) + 1);
	}
	return [...genreCounts.entries()]
		.sort((a, b) => b[1] - a[1])
		.slice(0, count)
		.map(([name]) => name);
}
