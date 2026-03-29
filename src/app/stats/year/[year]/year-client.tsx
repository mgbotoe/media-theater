"use client";

import { ChevronLeft, ChevronRight, Clock, Film, Loader2, Sparkles, Star, Tv } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { EnrichedDiaryEntry } from "@/app/api/stats/enrich/route";
import { AnimateIn } from "@/components/ui/animate-in";
import { AnimatedCounter } from "@/components/ui/animated-counter";
import { tmdbPosterUrl } from "@/lib/constants";
import { useEnrichedData } from "@/lib/hooks/use-enriched-data";
import { useStatsDiary } from "@/lib/hooks/use-stats-diary";
import { EMOJI_SCORES } from "@/lib/ratings";
import { aggregateGenres, getTopGenres } from "@/lib/stats-utils";

/** Each year gets a unique accent color */
const YEAR_THEMES: Record<number, { accent: string; glow: string }> = {
	2020: { accent: "#e63946", glow: "rgba(230,57,70,0.25)" },
	2021: { accent: "#2a9d8f", glow: "rgba(42,157,143,0.25)" },
	2022: { accent: "#e0922e", glow: "rgba(224,146,46,0.25)" },
	2023: { accent: "#a855f7", glow: "rgba(168,85,247,0.25)" },
	2024: { accent: "#f59e0b", glow: "rgba(245,158,11,0.25)" },
	2025: { accent: "#34d1bf", glow: "rgba(52,209,191,0.25)" },
	2026: { accent: "#ec4899", glow: "rgba(236,72,153,0.25)" },
	2027: { accent: "#3b82f6", glow: "rgba(59,130,246,0.25)" },
};

function getTheme(year: number) {
	return YEAR_THEMES[year] ?? { accent: "#a855f7", glow: "rgba(168,85,247,0.25)" };
}

interface YearReviewClientProps {
	year: number;
}

export function YearReviewClient({ year }: YearReviewClientProps) {
	const { entries, loaded } = useStatsDiary();
	const theme = getTheme(year);

	const yearEntries = useMemo(
		() => (loaded ? entries.filter((e) => new Date(e.watchedAt).getFullYear() === year) : []),
		[entries, loaded, year],
	);

	const { enrichedData, enrichLoading } = useEnrichedData(yearEntries, yearEntries.length > 0);

	// AI
	const [aiReview, setAiReview] = useState<{
		narrative: string;
		personality_type: string;
		fun_facts: string[];
	} | null>(null);
	const [aiLoading, setAiLoading] = useState(false);
	const aiFetched = useRef(false);

	const stats = useMemo(() => {
		if (yearEntries.length === 0) return null;

		let totalRuntime = 0;
		const enrichedMap = new Map<string, EnrichedDiaryEntry>();
		for (const item of enrichedData) {
			enrichedMap.set(item.titleId, item);
			if (item.runtime) totalRuntime += item.runtime;
		}

		const totalHours = Math.round(totalRuntime / 60);
		const totalMovies = yearEntries.filter((e) => e.mediaType === "movie").length;
		const totalTv = yearEntries.filter((e) => e.mediaType === "tv").length;
		const uniqueTitles = new Set(yearEntries.map((e) => e.titleId)).size;
		const genreCounts = aggregateGenres(enrichedData);
		const topGenreNames = getTopGenres(enrichedMap, 5);

		// Sorted timeline
		const sorted = [...yearEntries].sort(
			(a, b) => new Date(a.watchedAt).getTime() - new Date(b.watchedAt).getTime(),
		);
		const firstWatch = sorted[0];
		const lastWatch = sorted[sorted.length - 1];

		// Top 10 most-played
		const titleCounts = new Map<string, { entry: (typeof yearEntries)[0]; count: number }>();
		for (const e of yearEntries) {
			const existing = titleCounts.get(e.titleId);
			if (existing) existing.count++;
			else titleCounts.set(e.titleId, { entry: e, count: 1 });
		}
		const top10 = [...titleCounts.values()].sort((a, b) => b.count - a.count).slice(0, 10);

		// Top rated by emoji
		const ratedEntries = yearEntries
			.filter((e) => e.rating && EMOJI_SCORES[e.rating] !== undefined)
			.sort((a, b) => (EMOJI_SCORES[b.rating] ?? 0) - (EMOJI_SCORES[a.rating] ?? 0));
		const topRatedTitles = ratedEntries.slice(0, 5).map((e) => e.title);
		const ratingScores = ratedEntries.map((e) => EMOJI_SCORES[e.rating] ?? 5);
		const avgRating =
			ratingScores.length > 0 ? ratingScores.reduce((a, b) => a + b, 0) / ratingScores.length : 5;

		// Monthly
		const monthCounts = Array(12).fill(0) as number[];
		for (const e of yearEntries) monthCounts[new Date(e.watchedAt).getMonth()]++;
		const monthNames = [
			"Jan",
			"Feb",
			"Mar",
			"Apr",
			"May",
			"Jun",
			"Jul",
			"Aug",
			"Sep",
			"Oct",
			"Nov",
			"Dec",
		];
		const peakMonth = monthNames[monthCounts.indexOf(Math.max(...monthCounts))];

		// Genres sorted
		const sortedGenres = [...genreCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);

		return {
			totalPlays: yearEntries.length,
			totalHours,
			totalMovies,
			totalTv,
			uniqueTitles,
			firstWatch,
			lastWatch,
			top10,
			topGenreNames,
			topRatedTitles,
			avgRating,
			monthCounts,
			monthNames,
			peakMonth,
			sortedGenres,
			enrichedMap,
		};
	}, [yearEntries, enrichedData]);

	const fetchAiReview = useCallback(async () => {
		if (!stats || aiFetched.current || yearEntries.length < 5) return;
		aiFetched.current = true;
		setAiLoading(true);
		try {
			const res = await fetch("/api/ai/year-review", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					totalWatched: stats.totalPlays,
					movies: stats.totalMovies,
					tvShows: stats.totalTv,
					topGenres: stats.topGenreNames,
					topRated: stats.topRatedTitles,
					avgRating:
						stats.avgRating >= 8 ? "enthusiastic" : stats.avgRating >= 6 ? "moderate" : "critical",
				}),
			});
			if (res.ok) {
				const data = await res.json();
				setAiReview(data.review ?? null);
			}
		} catch {
			// silent
		} finally {
			setAiLoading(false);
		}
	}, [stats, yearEntries.length]);

	useEffect(() => {
		if (stats && !enrichLoading) fetchAiReview();
	}, [stats, enrichLoading, fetchAiReview]);

	if (!loaded || enrichLoading) {
		return (
			<div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
				<Loader2 className="h-10 w-10 animate-spin" style={{ color: theme.accent }} />
				<p className="text-sm text-text-muted">Loading your {year} story...</p>
			</div>
		);
	}

	if (!stats || yearEntries.length === 0) {
		return (
			<div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
				<Film className="h-16 w-16 text-text-muted/20" />
				<h1 className="font-heading text-2xl font-bold">No data for {year}</h1>
				<Link href="/stats" className="text-sm text-accent-purple hover:underline">
					← Back to Stats
				</Link>
			</div>
		);
	}

	const firstBackdrop = stats.firstWatch
		? stats.enrichedMap.get(stats.firstWatch.titleId)?.backdropPath
		: null;
	const lastBackdrop = stats.lastWatch
		? stats.enrichedMap.get(stats.lastWatch.titleId)?.backdropPath
		: null;

	return (
		<div className="-mt-14 pb-16">
			{/* ── HERO ── */}
			<section className="relative flex min-h-[90vh] items-center justify-center overflow-hidden">
				<div
					className="pointer-events-none absolute inset-0"
					style={{
						background: `radial-gradient(ellipse at 50% 60%, ${theme.glow}, transparent 55%)`,
					}}
				/>
				{firstBackdrop && (
					<Image
						src={`https://image.tmdb.org/t/p/original${firstBackdrop}`}
						alt=""
						fill
						sizes="100vw"
						className="object-cover opacity-[0.08] blur-[2px]"
					/>
				)}
				<div className="relative z-10 px-4 text-center">
					<div
						className="mb-6 flex items-center justify-center gap-4"
						style={{ animation: "fadeIn 0.5s ease-out both" }}
					>
						<Link
							href={`/stats/year/${year - 1}`}
							className="flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.08] text-text-muted hover:text-text-primary"
						>
							<ChevronLeft className="h-4 w-4" />
						</Link>
						<Link
							href={`/stats/year/${year + 1}`}
							className="flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.08] text-text-muted hover:text-text-primary"
						>
							<ChevronRight className="h-4 w-4" />
						</Link>
					</div>
					<p
						className="text-[13px] font-semibold uppercase tracking-[3px]"
						style={{ color: theme.accent, animation: "fadeUp 0.6s ease-out 0.1s both" }}
					>
						Year in Review
					</p>
					<h1
						className="mt-3 font-heading text-8xl font-bold text-text-primary md:text-[10rem]"
						style={{ animation: "fadeUp 0.8s ease-out 0.2s both" }}
					>
						{year}
					</h1>
					<p
						className="mt-4 text-lg text-text-secondary"
						style={{ animation: "fadeUp 0.6s ease-out 0.4s both" }}
					>
						<strong className="text-text-primary">
							<AnimatedCounter value={stats.totalPlays} />
						</strong>{" "}
						titles ·{" "}
						<strong className="text-text-primary">
							<AnimatedCounter value={stats.totalHours} delay={100} />
						</strong>{" "}
						hours ·{" "}
						<strong className="text-text-primary">
							<AnimatedCounter value={stats.uniqueTitles} delay={200} />
						</strong>{" "}
						unique
					</p>
				</div>
			</section>

			{/* ── FIRST WATCH — full-bleed backdrop ── */}
			{stats.firstWatch && (
				<AnimateIn>
					<WatchReveal
						entry={stats.firstWatch}
						enrichedMap={stats.enrichedMap}
						label="It all started with"
						accentColor={theme.accent}
					/>
				</AnimateIn>
			)}

			{/* ── TOP 10 — poster-forward ranked grid ── */}
			<AnimateIn>
				<section className="mx-auto max-w-[1400px] px-4 pt-20 md:px-12">
					<p
						className="text-[11px] font-semibold uppercase tracking-[2px]"
						style={{ color: theme.accent }}
					>
						Most Played
					</p>
					<h2 className="mt-2 font-heading text-3xl font-bold text-text-primary md:text-4xl">
						Your Top 10 of {year}
					</h2>
					<div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
						{stats.top10.map(({ entry, count }, i) => {
							const enriched = stats.enrichedMap.get(entry.titleId);
							const poster = tmdbPosterUrl(enriched?.posterPath || entry.posterPath, "lg");
							const imgSrc = poster;
							return (
								<Link
									key={entry.titleId}
									href={`/title/${entry.titleId}`}
									className="group relative overflow-hidden rounded-xl transition-all duration-[400ms] hover:-translate-y-1.5 hover:shadow-[0_16px_48px_rgba(0,0,0,0.5)]"
									style={{ animation: `fadeUp 0.4s ease-out ${0.05 + i * 0.04}s both` }}
								>
									<div className="relative aspect-[2/3]">
										{imgSrc ? (
											<Image
												src={imgSrc}
												alt={entry.title}
												fill
												sizes="(max-width: 640px) 50vw, 20vw"
												className="object-cover transition-transform duration-600 group-hover:scale-[1.06]"
											/>
										) : (
											<div className="flex h-full items-center justify-center bg-surface-raised">
												<Film className="h-8 w-8 text-text-muted" />
											</div>
										)}
									</div>

									{/* Rank badge */}
									<div
										className="absolute top-2 left-2 flex h-8 w-8 items-center justify-center rounded-lg font-heading text-sm font-bold text-white backdrop-blur-sm"
										style={{ background: i < 3 ? `${theme.accent}cc` : "rgba(0,0,0,0.6)" }}
									>
										{i + 1}
									</div>

									{/* Bottom overlay */}
									<div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent p-3 pt-8">
										<h3 className="line-clamp-2 text-[13px] font-semibold text-white">
											{entry.title}
										</h3>
										<div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-white/60">
											{entry.mediaType === "tv" ? (
												<Tv className="h-2.5 w-2.5" />
											) : (
												<Film className="h-2.5 w-2.5" />
											)}
											<span>{count}× played</span>
											{entry.rating && <span>{entry.rating}</span>}
										</div>
									</div>
								</Link>
							);
						})}
					</div>
				</section>
			</AnimateIn>

			{/* ── GENRES ── */}
			<AnimateIn>
				<section className="mx-auto max-w-[1400px] px-4 pt-20 md:px-12">
					<p
						className="text-[11px] font-semibold uppercase tracking-[2px]"
						style={{ color: theme.accent }}
					>
						Your {year} Taste
					</p>
					<h2 className="mt-2 font-heading text-3xl font-bold text-text-primary">
						Genre Breakdown
					</h2>
					<div className="mt-6 space-y-2">
						{stats.sortedGenres.map(([genre, count], i) => {
							const max = stats.sortedGenres[0][1];
							const width = (count / max) * 100;
							return (
								<div
									key={genre}
									className="flex items-center gap-4"
									style={{ animation: `fadeUp 0.3s ease-out ${0.05 + i * 0.04}s both` }}
								>
									<span className="w-24 text-right text-sm text-text-secondary md:w-28">
										{genre}
									</span>
									<div className="h-7 flex-1 overflow-hidden rounded-full bg-white/[0.04]">
										<div
											className="flex h-full items-center rounded-full px-3 text-xs font-bold text-white transition-all duration-700"
											style={{ width: `${width}%`, background: theme.accent }}
										>
											{count}
										</div>
									</div>
								</div>
							);
						})}
					</div>
				</section>
			</AnimateIn>

			{/* ── MONTHLY TIMELINE ── */}
			<AnimateIn>
				<section className="mx-auto max-w-[1400px] px-4 pt-20 md:px-12">
					<p
						className="text-[11px] font-semibold uppercase tracking-[2px]"
						style={{ color: theme.accent }}
					>
						Month by Month
					</p>
					<h2 className="mt-2 font-heading text-3xl font-bold text-text-primary">
						{stats.peakMonth} was your peak
					</h2>
					<div className="mt-6 flex gap-1.5 md:gap-2" style={{ height: 160 }}>
						{stats.monthCounts.map((count, i) => {
							const max = Math.max(...stats.monthCounts, 1);
							const barHeight = Math.max((count / max) * 100, 4);
							const isPeak = count === max && count > 0;
							return (
								<div key={stats.monthNames[i]} className="relative flex-1">
									{/* Count label */}
									<span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[10px] font-bold text-text-muted">
										{count || ""}
									</span>
									{/* Bar */}
									<div
										className="absolute bottom-5 left-0 right-0 rounded-t transition-all duration-500"
										style={{
											height: `${barHeight}%`,
											background: isPeak ? theme.accent : "rgba(255,255,255,0.06)",
										}}
									/>
									{/* Month label */}
									<span className="absolute bottom-0 left-1/2 -translate-x-1/2 text-[10px] text-text-muted">
										{stats.monthNames[i]}
									</span>
								</div>
							);
						})}
					</div>
				</section>
			</AnimateIn>

			{/* ── LAST WATCH — full-bleed backdrop ── */}
			{stats.lastWatch && (
				<AnimateIn>
					<div className="pt-16">
						<WatchReveal
							entry={stats.lastWatch}
							enrichedMap={stats.enrichedMap}
							label="The year ended with"
							accentColor={theme.accent}
						/>
					</div>
				</AnimateIn>
			)}

			{/* ── AI PERSONALITY ── */}
			<AnimateIn>
				<section className="mx-auto max-w-[1400px] px-4 pt-20 md:px-12">
					{aiLoading ? (
						<div className="flex flex-col items-center gap-3 py-16 text-center">
							<Sparkles className="h-10 w-10 animate-pulse" style={{ color: theme.accent }} />
							<p className="text-sm text-text-muted">AI is analyzing your {year}...</p>
						</div>
					) : aiReview ? (
						<div
							className="rounded-3xl border px-6 py-10 text-center md:px-16 md:py-16"
							style={{ borderColor: `${theme.accent}20`, background: `${theme.accent}05` }}
						>
							<Sparkles className="mx-auto mb-4 h-10 w-10" style={{ color: theme.accent }} />
							<p
								className="text-[11px] font-semibold uppercase tracking-[2px]"
								style={{ color: theme.accent }}
							>
								Your {year} Personality
							</p>
							<h2 className="mt-3 font-heading text-4xl font-bold text-text-primary md:text-5xl">
								{aiReview.personality_type}
							</h2>
							<p className="mx-auto mt-5 max-w-2xl text-base leading-[1.8] text-text-secondary">
								{aiReview.narrative}
							</p>
							{aiReview.fun_facts.length > 0 && (
								<div className="mx-auto mt-8 max-w-lg space-y-2.5">
									{aiReview.fun_facts.map((fact) => (
										<p key={fact} className="text-sm text-text-muted">
											<span style={{ color: theme.accent }}>✦</span> {fact}
										</p>
									))}
								</div>
							)}
						</div>
					) : yearEntries.length >= 5 ? (
						<div className="text-center">
							<button
								type="button"
								onClick={() => {
									aiFetched.current = false;
									fetchAiReview();
								}}
								className="inline-flex items-center gap-2 rounded-[14px] px-6 py-3 text-sm font-semibold transition-all duration-200"
								style={{
									background: `${theme.accent}15`,
									color: theme.accent,
									border: `1px solid ${theme.accent}30`,
								}}
							>
								<Sparkles className="h-4 w-4" />
								Generate AI Review
							</button>
						</div>
					) : null}
				</section>
			</AnimateIn>

			{/* ── SHAREABLE SUMMARY CARD ── */}
			<AnimateIn>
				<section className="mx-auto max-w-[600px] px-4 pt-20 md:px-12">
					<div
						className="rounded-3xl border p-8 text-center md:p-12"
						style={{
							borderColor: `${theme.accent}20`,
							background: `linear-gradient(135deg, ${theme.accent}08, ${theme.accent}03)`,
						}}
						id="year-summary-card"
					>
						<p className="text-[10px] font-semibold uppercase tracking-[3px] text-text-muted">
							CineVault · Year in Review
						</p>
						<h3 className="mt-4 font-heading text-5xl font-bold" style={{ color: theme.accent }}>
							{year}
						</h3>
						<div className="mt-6 grid grid-cols-3 gap-4">
							<div>
								<p className="font-heading text-2xl font-bold text-text-primary">
									{stats.totalPlays}
								</p>
								<p className="text-[10px] text-text-muted">plays</p>
							</div>
							<div>
								<p className="font-heading text-2xl font-bold text-text-primary">
									{stats.totalHours}
								</p>
								<p className="text-[10px] text-text-muted">hours</p>
							</div>
							<div>
								<p className="font-heading text-2xl font-bold text-text-primary">
									{stats.uniqueTitles}
								</p>
								<p className="text-[10px] text-text-muted">titles</p>
							</div>
						</div>
						{stats.topGenreNames.length > 0 && (
							<div className="mt-4 flex flex-wrap justify-center gap-1.5">
								{stats.topGenreNames.map((g) => (
									<span
										key={g}
										className="rounded-full px-2.5 py-0.5 text-[10px] font-medium"
										style={{ background: `${theme.accent}15`, color: theme.accent }}
									>
										{g}
									</span>
								))}
							</div>
						)}
						{aiReview && (
							<p className="mt-4 font-heading text-lg font-bold text-text-primary">
								{aiReview.personality_type}
							</p>
						)}
					</div>
					<p className="mt-3 text-center text-[10px] text-text-muted">
						Screenshot to share your year
					</p>
				</section>
			</AnimateIn>

			{/* ── BACK ── */}
			<div className="mt-16 text-center">
				<Link href="/stats" className="text-sm text-text-muted hover:text-text-primary">
					← Back to Your CineVault
				</Link>
			</div>
		</div>
	);
}

/** Full-bleed backdrop reveal for a single diary entry */
function WatchReveal({
	entry,
	enrichedMap,
	label,
	accentColor,
}: {
	entry: {
		titleId: string;
		title: string;
		mediaType: "movie" | "tv";
		watchedAt: string;
		rating: string;
		posterPath: string | null;
	};
	enrichedMap: Map<string, EnrichedDiaryEntry>;
	label: string;
	accentColor: string;
}) {
	const enriched = enrichedMap.get(entry.titleId);
	const backdrop = enriched?.backdropPath
		? `https://image.tmdb.org/t/p/original${enriched.backdropPath}`
		: null;
	const poster = tmdbPosterUrl(entry.posterPath, "lg");
	const date = new Date(entry.watchedAt);
	const dateStr = date.toLocaleDateString("en-US", { month: "long", day: "numeric" });

	return (
		<section className="relative min-h-[50vh] overflow-hidden">
			{/* Full-bleed backdrop */}
			{backdrop && (
				<>
					<Image
						src={backdrop}
						alt=""
						fill
						sizes="100vw"
						className="object-cover brightness-[0.25] saturate-[1.3]"
					/>
					<div
						className="absolute inset-0"
						style={{
							background:
								"linear-gradient(to bottom, var(--background) 0%, transparent 30%, transparent 70%, var(--background) 100%)",
						}}
					/>
				</>
			)}

			<div className="relative z-10 mx-auto flex max-w-[1400px] items-center gap-8 px-4 py-16 md:px-12 md:py-24">
				{/* Poster */}
				{poster && (
					<Link href={`/title/${entry.titleId}`} className="group hidden flex-shrink-0 md:block">
						<Image
							src={poster}
							alt={entry.title}
							width={180}
							height={270}
							className="rounded-2xl shadow-[0_20px_60px_rgba(0,0,0,0.6)] transition-transform duration-500 group-hover:-translate-y-1 group-hover:scale-[1.02]"
						/>
					</Link>
				)}

				{/* Info */}
				<div>
					<p
						className="text-[11px] font-semibold uppercase tracking-[2px]"
						style={{ color: accentColor }}
					>
						{label}
					</p>
					<Link href={`/title/${entry.titleId}`}>
						<h2 className="mt-2 font-heading text-3xl font-bold text-text-primary transition-colors hover:text-accent-purple md:text-5xl">
							{entry.title}
						</h2>
					</Link>
					<div className="mt-3 flex items-center gap-3 text-sm text-text-muted">
						{entry.mediaType === "tv" ? <Tv className="h-4 w-4" /> : <Film className="h-4 w-4" />}
						<span>{dateStr}</span>
						{entry.rating && <span className="text-lg">{entry.rating}</span>}
					</div>
					{enriched?.genres && enriched.genres.length > 0 && (
						<div className="mt-3 flex flex-wrap gap-1.5">
							{enriched.genres.slice(0, 4).map((g) => (
								<span
									key={g}
									className="rounded-full px-3 py-0.5 text-[11px] font-medium"
									style={{ background: `${accentColor}15`, color: accentColor }}
								>
									{g}
								</span>
							))}
						</div>
					)}
				</div>
			</div>
		</section>
	);
}
