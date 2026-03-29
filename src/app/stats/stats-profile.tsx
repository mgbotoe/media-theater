"use client";

import { Clock, Film, Flame, Loader2, Star, Tv } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { PosterFallback } from "@/components/media/poster-fallback";
import { AnimateIn } from "@/components/ui/animate-in";
import { AnimatedCounter } from "@/components/ui/animated-counter";
import { tmdbPosterUrl, tmdbProfileUrl } from "@/lib/constants";
import { useEnrichedData } from "@/lib/hooks/use-enriched-data";
import { useStatsDiary } from "@/lib/hooks/use-stats-diary";
import {
	aggregateActors,
	aggregateGenres,
	calculateStreaks,
	groupEntriesByTime,
} from "@/lib/stats-utils";

export function StatsProfile() {
	const { entries, loaded } = useStatsDiary();
	const { enrichedData, enrichLoading } = useEnrichedData(entries, loaded);
	const [hoveredHour, setHoveredHour] = useState<number | null>(null);

	const stats = useMemo(() => {
		if (entries.length === 0 || enrichedData.length === 0) return null;

		let totalRuntime = 0;
		for (const item of enrichedData) {
			if (item.runtime) totalRuntime += item.runtime;
		}

		const totalHours = Math.round(totalRuntime / 60);
		const totalDays = Math.round(totalHours / 24);
		const totalMovies = entries.filter((e) => e.mediaType === "movie").length;
		const totalTv = entries.filter((e) => e.mediaType === "tv").length;
		const genreCounts = aggregateGenres(enrichedData);
		const actorCounts = aggregateActors(enrichedData);
		const streaks = calculateStreaks(entries);
		const timeGroups = groupEntriesByTime(entries);

		// Hero backdrop — most-played title that has a backdrop (most relevant to the user)
		const playCountMap = new Map<string, number>();
		for (const e of entries) {
			playCountMap.set(e.titleId, (playCountMap.get(e.titleId) || 0) + 1);
		}
		const heroBg =
			enrichedData
				.filter((e) => e.backdropPath)
				.sort((a, b) => (playCountMap.get(b.titleId) ?? 0) - (playCountMap.get(a.titleId) ?? 0))[0]
				?.backdropPath ?? null;

		// Top 10 most-played titles with posters
		const titleCounts = new Map<
			string,
			{
				titleId: string;
				title: string;
				posterPath: string | null;
				mediaType: string;
				count: number;
			}
		>();
		for (const e of entries) {
			const existing = titleCounts.get(e.titleId);
			if (existing) existing.count++;
			else
				titleCounts.set(e.titleId, {
					titleId: e.titleId,
					title: e.title,
					posterPath: e.posterPath,
					mediaType: e.mediaType,
					count: 1,
				});
		}
		const topTitlesRaw = [...titleCounts.values()].sort((a, b) => b.count - a.count).slice(0, 10);
		// Use posterPath from enrichment (has actual TMDB poster), fallback to diary, then backdrop
		const enrichedLookup = new Map(enrichedData.map((e) => [e.titleId, e]));
		const topTitles = topTitlesRaw.map((t) => {
			const enriched = enrichedLookup.get(t.titleId);
			const poster = enriched?.posterPath || t.posterPath || null;
			return { ...t, posterPath: poster };
		});

		// Genre cards with backdrop
		const sortedGenres = [...genreCounts.entries()].sort((a, b) => b[1] - a[1]);
		const genreData = sortedGenres.slice(0, 6).map(([genre, count]) => {
			const best = enrichedData
				.filter((e) => e.genres.includes(genre))
				.sort((a, b) => b.voteAverage - a.voteAverage)[0];
			return { genre, count, backdropPath: best?.backdropPath ?? null };
		});

		// Top actors with photos
		const sortedActors = [...actorCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12);
		const actorData = sortedActors.map(([name, count]) => {
			let profilePath: string | null = null;
			let personId: number | null = null;
			for (const item of enrichedData) {
				const actor = item.cast.find((c) => c.name === name);
				if (actor) {
					personId = actor.id;
					profilePath = actor.profilePath ?? null;
					if (profilePath) break;
				}
			}
			return { name, count, profilePath, personId };
		});

		// Peak hour/day
		const peakHour = timeGroups.hourCounts.indexOf(Math.max(...timeGroups.hourCounts));
		const peakDay = timeGroups.dayCounts.indexOf(Math.max(...timeGroups.dayCounts));
		const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

		// Years
		const yearCounts = new Map<number, number>();
		for (const e of entries) {
			const y = new Date(e.watchedAt).getFullYear();
			yearCounts.set(y, (yearCounts.get(y) || 0) + 1);
		}
		const years = [...yearCounts.entries()].sort((a, b) => b[0] - a[0]);

		return {
			totalEntries: entries.length,
			totalHours,
			totalDays,
			totalMovies,
			totalTv,
			heroBg,
			topTitles,
			genreData,
			actorData,
			streaks,
			peakHour,
			peakDay: dayNames[peakDay],
			timeGroups,
			years,
		};
	}, [entries, enrichedData]);

	if (!loaded || (enrichLoading && enrichedData.length === 0)) {
		return (
			<div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
				<Loader2 className="h-10 w-10 animate-spin text-accent-purple/40" />
				<p className="text-sm text-text-muted">Building your cinematic profile...</p>
			</div>
		);
	}

	if (entries.length === 0) {
		return (
			<div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 text-center">
				<Film className="h-16 w-16 text-text-muted/20" />
				<h1 className="font-heading text-2xl font-bold text-text-primary">No stats yet</h1>
				<p className="max-w-md text-sm text-text-secondary">
					Start watching to build your cinematic profile.
				</p>
			</div>
		);
	}

	if (!stats) return null;

	return (
		<div className="-mt-14 pb-16">
			{/* ── HERO — full-bleed backdrop + dramatic stat ── */}
			<section className="group/hero relative flex min-h-[90vh] items-center justify-center overflow-hidden">
				{stats.heroBg && (
					<Image
						src={`https://image.tmdb.org/t/p/original${stats.heroBg}`}
						alt=""
						fill
						sizes="100vw"
						className="object-cover brightness-[0.15] saturate-[1.3] transition-transform duration-[10s] ease-out group-hover/hero:scale-[1.03]"
						priority
					/>
				)}
				<div
					className="absolute inset-0"
					style={{
						background: [
							"radial-gradient(ellipse at 30% 50%, var(--accent-purple-glow), transparent 50%)",
							"radial-gradient(ellipse at 70% 50%, var(--accent-teal-glow), transparent 50%)",
							"linear-gradient(to bottom, transparent 60%, var(--background) 100%)",
						].join(", "),
					}}
				/>

				<div className="relative z-10 px-4 text-center">
					<p
						className="mb-4 text-[13px] font-semibold uppercase tracking-[4px] text-accent-purple"
						style={{ animation: "fadeUp 0.6s ease-out both" }}
					>
						Your CineVault
					</p>
					<h1
						className="font-heading text-6xl font-bold leading-[1] text-text-primary md:text-8xl"
						style={{ animation: "fadeUp 0.8s ease-out 0.15s both" }}
					>
						<AnimatedCounter value={stats.totalHours} />
					</h1>
					<p
						className="mt-2 text-xl text-text-secondary md:text-2xl"
						style={{ animation: "fadeUp 0.7s ease-out 0.3s both" }}
					>
						hours in other worlds
					</p>
					<p
						className="mt-1 text-sm text-text-muted"
						style={{ animation: "fadeUp 0.5s ease-out 0.45s both" }}
					>
						<AnimatedCounter value={stats.totalDays} delay={100} /> full days ·{" "}
						<AnimatedCounter value={stats.totalEntries} delay={200} /> plays
					</p>
					<div
						className="mt-8 flex flex-wrap justify-center gap-3"
						style={{ animation: "fadeUp 0.5s ease-out 0.55s both" }}
					>
						<StatPill
							icon={<Film className="h-3.5 w-3.5" />}
							value={stats.totalMovies}
							label="movies"
							color="gold"
							animateDelay={300}
						/>
						<StatPill
							icon={<Tv className="h-3.5 w-3.5" />}
							value={stats.totalTv}
							label="episodes"
							color="teal"
							animateDelay={400}
						/>
						<StatPill
							icon={<Flame className="h-3.5 w-3.5" />}
							value={stats.streaks.maxStreak}
							label="day streak"
							color="red"
							animateDelay={500}
						/>
					</div>
				</div>
			</section>

			{/* ── MOST WATCHED — poster row with rankings ── */}
			<AnimateIn>
				<section className="mx-auto max-w-[1400px] px-4 pt-20 md:px-12">
					<SectionLabel label="Most Watched" />
					<h2 className="mt-2 font-heading text-3xl font-bold text-text-primary md:text-4xl">
						Your all-time favorites
					</h2>
					<div className="mt-8 scrollbar-hide flex gap-4 overflow-x-auto pb-4">
						{stats.topTitles.map(({ titleId, title, posterPath, count }, i) => {
							const poster = tmdbPosterUrl(posterPath, "lg");
							return (
								<Link
									key={titleId}
									href={`/title/${titleId}`}
									className="group w-[160px] flex-shrink-0 md:w-[180px]"
									style={{ animation: `fadeUp 0.4s ease-out ${0.05 + i * 0.05}s both` }}
								>
									<div className="relative overflow-hidden rounded-xl transition-all duration-[400ms] group-hover:-translate-y-2 group-hover:shadow-[0_16px_48px_rgba(0,0,0,0.5),0_0_20px_var(--accent-purple-glow)]">
										{poster ? (
											<Image
												src={poster}
												alt={title}
												width={180}
												height={270}
												className="aspect-[2/3] w-full object-cover transition-transform duration-600 group-hover:scale-[1.05]"
											/>
										) : (
											<div className="aspect-[2/3]">
												<PosterFallback title={title} />
											</div>
										)}
										{/* Rank badge */}
										<div className="absolute top-2 left-2 flex h-8 w-8 items-center justify-center rounded-lg bg-black/60 font-heading text-sm font-bold text-white backdrop-blur-sm">
											{i + 1}
										</div>
										{/* Play count */}
										<div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent px-3 pt-6 pb-2">
											<p className="text-xs font-bold text-white">{count}× played</p>
										</div>
									</div>
									<h4 className="mt-2.5 line-clamp-2 text-[13px] font-medium text-text-primary transition-colors group-hover:text-accent-red">
										{title}
									</h4>
								</Link>
							);
						})}
					</div>
				</section>
			</AnimateIn>

			{/* ── GENRES — large backdrop cards ── */}
			<AnimateIn>
				<section className="mx-auto max-w-[1400px] px-4 pt-20 md:px-12">
					<SectionLabel label="Your Genres" />
					<h2 className="mt-2 font-heading text-3xl font-bold text-text-primary md:text-4xl">
						What draws you in
					</h2>
					<div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3">
						{stats.genreData.map(({ genre, count, backdropPath }, i) => {
							const percent = Math.round((count / stats.totalEntries) * 100);
							return (
								<div
									key={genre}
									className="group relative h-48 overflow-hidden rounded-2xl border border-white/[0.06] transition-all duration-400 hover:-translate-y-1 hover:shadow-[0_16px_48px_rgba(0,0,0,0.5)] md:h-56"
									style={{ animation: `fadeUp 0.4s ease-out ${0.05 + i * 0.05}s both` }}
								>
									{backdropPath ? (
										<Image
											src={`https://image.tmdb.org/t/p/w1280${backdropPath}`}
											alt={genre}
											fill
											sizes="(max-width: 768px) 50vw, 33vw"
											className="object-cover brightness-[0.3] saturate-[1.2] transition-transform duration-600 group-hover:scale-[1.08]"
										/>
									) : (
										<div className="absolute inset-0 bg-surface" />
									)}
									<div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
									<div className="absolute bottom-0 left-0 right-0 p-5">
										<h3 className="font-heading text-xl font-bold text-white">{genre}</h3>
										<p className="mt-1 text-sm text-white/60">
											{count} plays · {percent}%
										</p>
										<div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-white/10">
											<div
												className="h-full rounded-full bg-accent-purple"
												style={{ width: `${percent}%` }}
											/>
										</div>
									</div>
								</div>
							);
						})}
					</div>
				</section>
			</AnimateIn>

			{/* ── ACTORS — large circular photos ── */}
			<AnimateIn>
				<section className="mx-auto max-w-[1400px] px-4 pt-20 md:px-12">
					<SectionLabel label="Your Actors" />
					<h2 className="mt-2 font-heading text-3xl font-bold text-text-primary md:text-4xl">
						The faces you love
					</h2>
					<div className="mt-8 scrollbar-hide flex gap-8 overflow-x-auto pb-4">
						{stats.actorData.map(({ name, count, profilePath, personId }, i) => {
							const photoUrl = profilePath ? tmdbProfileUrl(profilePath, "md") : null;
							return (
								<Link
									key={name}
									href={personId ? `/person/${personId}` : "#"}
									className="group flex w-[120px] flex-shrink-0 flex-col items-center text-center"
									style={{ animation: `fadeUp 0.4s ease-out ${0.05 + i * 0.05}s both` }}
								>
									<div className="relative h-[120px] w-[120px] overflow-hidden rounded-full border-3 border-white/[0.08] transition-all duration-300 group-hover:border-accent-purple group-hover:scale-[1.08] group-hover:shadow-[0_0_30px_var(--accent-purple-glow)]">
										{photoUrl ? (
											<Image
												src={photoUrl}
												alt={name}
												fill
												sizes="120px"
												className="object-cover"
											/>
										) : (
											<div className="flex h-full w-full items-center justify-center bg-surface-raised text-2xl font-bold text-text-muted">
												{name
													.split(" ")
													.map((n) => n[0])
													.join("")
													.slice(0, 2)}
											</div>
										)}
									</div>
									<p className="mt-3 line-clamp-1 text-sm font-semibold text-text-primary transition-colors group-hover:text-accent-purple">
										{name}
									</p>
									<p className="text-xs text-text-muted">{count} titles</p>
								</Link>
							);
						})}
					</div>
				</section>
			</AnimateIn>

			{/* ── PATTERNS — interactive ── */}
			<AnimateIn>
				<section className="mx-auto max-w-[1400px] px-4 pt-20 md:px-12">
					<SectionLabel label="Your Patterns" />
					<h2 className="mt-2 font-heading text-3xl font-bold text-text-primary md:text-4xl">
						When you watch
					</h2>

					<div className="mt-8 grid gap-4 sm:grid-cols-3">
						<GlassCard
							label="Peak Hour"
							value={formatHour(stats.peakHour)}
							sublabel={getTimePersonality(stats.peakHour)}
							color="teal"
						/>
						<GlassCard
							label="Favorite Day"
							value={stats.peakDay}
							sublabel="Your go-to day"
							color="gold"
						/>
						<GlassCard
							label="Best Streak"
							value={`${stats.streaks.maxStreak} days`}
							sublabel={
								stats.streaks.currentStreak > 0
									? `${stats.streaks.currentStreak} days active 🔥`
									: "Start one today"
							}
							color="red"
						/>
					</div>

					{/* Interactive hourly chart */}
					<div className="mt-6 rounded-2xl border border-white/[0.06] bg-white/[0.03] p-6">
						<div className="mb-3 flex items-center justify-between">
							<p className="text-xs font-semibold uppercase tracking-wide text-text-muted">
								24-Hour Activity
							</p>
							{hoveredHour !== null && (
								<p className="text-xs text-text-secondary">
									<span className="font-bold text-accent-purple">{formatHour(hoveredHour)}</span>
									{" · "}
									{stats.timeGroups.hourCounts[hoveredHour]} plays
								</p>
							)}
						</div>
						<div className="flex items-end gap-0.5" style={{ height: 112 }}>
							{stats.timeGroups.hourCounts.map((count, hour) => {
								const max = Math.max(...stats.timeGroups.hourCounts, 1);
								const barHeight = Math.max((count / max) * 100, 3);
								const isPeak = hour === stats.peakHour;
								const isHovered = hour === hoveredHour;
								return (
									<button
										type="button"
										key={hour}
										className="relative flex-1 cursor-pointer"
										style={{ height: "100%" }}
										onMouseEnter={() => setHoveredHour(hour)}
										onMouseLeave={() => setHoveredHour(null)}
									>
										<div
											className={`absolute bottom-0 left-0 right-0 rounded-t transition-all duration-200 ${isPeak ? "bg-accent-purple" : isHovered ? "bg-accent-purple/60" : "bg-white/[0.08] hover:bg-white/[0.15]"}`}
											style={{ height: `${barHeight}%` }}
										/>
									</button>
								);
							})}
						</div>
						<div className="mt-1 flex justify-between text-[10px] text-text-muted">
							<span>12am</span>
							<span>6am</span>
							<span>12pm</span>
							<span>6pm</span>
							<span>11pm</span>
						</div>
					</div>
				</section>
			</AnimateIn>

			{/* ── YEAR IN REVIEW LINKS ── */}
			<AnimateIn>
				<section className="mx-auto max-w-[1400px] px-4 pt-20 md:px-12">
					<SectionLabel label="Year in Review" />
					<h2 className="mt-2 font-heading text-3xl font-bold text-text-primary md:text-4xl">
						Your story, year by year
					</h2>
					<div className="mt-8 grid gap-3 sm:grid-cols-2 md:grid-cols-3">
						{stats.years.map(([year, count], i) => (
							<Link
								key={year}
								href={`/stats/year/${year}`}
								className="group relative overflow-hidden rounded-2xl border border-white/[0.06] bg-white/[0.03] px-6 py-6 transition-all duration-300 hover:-translate-y-1 hover:border-accent-purple/30 hover:shadow-[0_12px_40px_rgba(0,0,0,0.4)]"
								style={{ animation: `fadeUp 0.35s ease-out ${0.05 + i * 0.05}s both` }}
							>
								<span className="font-heading text-4xl font-bold text-text-primary transition-colors group-hover:text-accent-purple">
									{year}
								</span>
								<p className="mt-1 text-sm text-text-muted">{count} plays</p>
								<span className="absolute right-6 top-1/2 -translate-y-1/2 text-lg text-text-muted transition-all group-hover:translate-x-1 group-hover:text-accent-purple">
									→
								</span>
							</Link>
						))}
					</div>
				</section>
			</AnimateIn>
		</div>
	);
}

function SectionLabel({ label }: { label: string }) {
	return (
		<p className="text-[11px] font-semibold uppercase tracking-[2px] text-accent-purple">{label}</p>
	);
}

function StatPill({
	icon,
	value,
	label,
	color,
	animateDelay,
}: {
	icon: React.ReactNode;
	value: number;
	label: string;
	color: "red" | "gold" | "teal" | "purple";
	animateDelay?: number;
}) {
	const colors = {
		red: "border-accent-red/20 bg-accent-red/8 text-accent-red",
		gold: "border-accent-gold/20 bg-accent-gold/8 text-accent-gold",
		teal: "border-accent-teal/20 bg-accent-teal/8 text-accent-teal",
		purple: "border-accent-purple/20 bg-accent-purple/8 text-accent-purple",
	};
	return (
		<div className={`flex items-center gap-2 rounded-full border px-4 py-2 ${colors[color]}`}>
			{icon}
			<span className="font-heading text-sm font-bold">
				<AnimatedCounter value={value} delay={animateDelay} duration={800} />
			</span>
			<span className="text-xs opacity-70">{label}</span>
		</div>
	);
}

function GlassCard({
	label,
	value,
	sublabel,
	color,
}: {
	label: string;
	value: string;
	sublabel: string;
	color: "red" | "gold" | "teal" | "purple";
}) {
	const accent = {
		red: "text-accent-red",
		gold: "text-accent-gold",
		teal: "text-accent-teal",
		purple: "text-accent-purple",
	};
	return (
		<div className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-6 transition-all duration-300 hover:bg-white/[0.06]">
			<p className={`text-xs font-semibold uppercase tracking-wide ${accent[color]}`}>{label}</p>
			<p className="mt-2 font-heading text-3xl font-bold text-text-primary">{value}</p>
			<p className="mt-1 text-sm text-text-muted">{sublabel}</p>
		</div>
	);
}

function formatHour(hour: number): string {
	if (hour === 0) return "12 AM";
	if (hour === 12) return "12 PM";
	return hour < 12 ? `${hour} AM` : `${hour - 12} PM`;
}

function getTimePersonality(hour: number): string {
	if (hour >= 21 || hour < 5) return "Night owl 🦉";
	if (hour < 12) return "Early bird 🌅";
	if (hour < 17) return "Afternoon viewer 🌤️";
	return "Evening watcher 🌙";
}
