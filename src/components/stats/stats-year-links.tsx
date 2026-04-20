"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { AnimateIn } from "@/components/ui/animate-in";
import { tmdbPosterUrl } from "@/lib/constants";
import type { DiaryEntry } from "@/lib/hooks/use-diary";

interface StatsYearLinksProps {
	years: [number, number][];
	entries: DiaryEntry[];
}

/**
 * Editorial year rail — each year is a poster card with its top-rated film as
 * the face, year overlaid, count + top-pick title as meta. Horizontal scroll
 * with fade edges (matches Known For / Company Kept pattern).
 */
export function StatsYearLinks({ years, entries }: StatsYearLinksProps) {
	const maxCount = Math.max(...years.map(([, c]) => c));
	const peakYear = years.find(([, c]) => c === maxCount)?.[0];

	// For each year, pick the "pinnacle" entry. Logic:
	// 1) highest-rated entry WITH a poster wins
	// 2) if no rated-with-poster, take any entry WITH a poster
	// 3) if nothing has a poster, take highest-rated regardless
	// Trakt imports often lack posterPath for older watches — this guarantees a
	// poster whenever the diary has at least one for that year.
	const pinnacleByYear = useMemo(() => {
		type Pick = {
			title: string;
			posterPath: string | null;
			rating: string;
			titleId: string;
			mediaType: "movie" | "tv";
		};
		const map = new Map<number, Pick>();
		for (const e of entries) {
			if (!e.watchedAt || e.deletedAt) continue;
			const y = Number(e.watchedAt.slice(0, 4));
			if (!Number.isFinite(y)) continue;
			const candidate: Pick = {
				title: e.title,
				posterPath: e.posterPath,
				rating: e.rating,
				titleId: e.titleId,
				mediaType: e.mediaType,
			};
			const prev = map.get(y);
			if (!prev) {
				map.set(y, candidate);
				continue;
			}
			const score = (p: Pick) => {
				const r = Number(p.rating) || 0;
				// Posters weigh MORE than rating — we want a visible face per year.
				return (p.posterPath ? 1000 : 0) + r;
			};
			if (score(candidate) > score(prev)) {
				map.set(y, candidate);
			}
		}
		return map;
	}, [entries]);

	// Trakt-imported entries often lack posterPath. When the pinnacle for a year
	// has no posterPath, fetch one via /api/poster (TMDB lookup by titleId) so the
	// year rail shows a face instead of year text. Keyed by year; only runs when
	// a pinnacle is missing its poster.
	const [enrichedPosters, setEnrichedPosters] = useState<Map<number, string>>(new Map());
	useEffect(() => {
		const missing: { year: number; type: "movie" | "tv"; id: string }[] = [];
		for (const [year, p] of pinnacleByYear.entries()) {
			if (p.posterPath) continue;
			const idPart = p.titleId.replace(/^(movie|tv)-/, "");
			if (!idPart || !/^\d+$/.test(idPart)) continue;
			missing.push({ year, type: p.mediaType, id: idPart });
		}
		if (missing.length === 0) return;

		let cancelled = false;
		Promise.all(
			missing.map(async (m) => {
				try {
					const res = await fetch(`/api/poster?type=${m.type}&id=${m.id}`);
					if (!res.ok) return null;
					const { posterPath } = (await res.json()) as { posterPath: string | null };
					return posterPath ? ({ year: m.year, posterPath } as const) : null;
				} catch {
					return null;
				}
			}),
		).then((results) => {
			if (cancelled) return;
			const next = new Map<number, string>();
			for (const r of results) if (r) next.set(r.year, r.posterPath);
			if (next.size > 0) setEnrichedPosters(next);
		});

		return () => {
			cancelled = true;
		};
	}, [pinnacleByYear]);

	// Sort descending so most recent year sits on the left (entry point).
	const sortedYears = useMemo(() => [...years].sort((a, b) => b[0] - a[0]), [years]);

	return (
		<AnimateIn>
			<section className="mx-auto max-w-[1400px] px-4 pt-10 md:px-12 md:pt-16">
				<div className="mb-6 grid grid-cols-[auto_1fr_auto] items-baseline gap-6 border-b border-rule pb-5">
					<span className="font-serif text-5xl font-medium text-ink-faint tabular-nums md:text-6xl">
						01
					</span>
					<div>
						<div className="mb-2 flex items-center gap-2 font-mono text-[11px] tracking-[0.2em] text-ink-faint uppercase">
							<span className="text-brand-ink">/01/</span>
							<span>The Archive</span>
						</div>
						<h2
							className="font-serif text-3xl font-medium text-ink md:text-4xl"
							style={{ letterSpacing: "-0.01em" }}
						>
							Your story,{" "}
							<em className="text-brand-ink" style={{ fontStyle: "italic" }}>
								year by year.
							</em>
						</h2>
					</div>
					<span className="font-mono text-[10px] tracking-[0.2em] text-ink-faint uppercase">
						{years.length} {years.length === 1 ? "year" : "years"}
					</span>
				</div>

				{/* Horizontal year rail — fade edges hint at more */}
				<div className="relative">
					<div
						className="pointer-events-none absolute inset-y-0 left-0 z-[1] w-10 md:-left-12 md:w-16"
						style={{
							background: "linear-gradient(to right, var(--background) 0%, transparent 100%)",
						}}
					/>
					<div
						className="pointer-events-none absolute inset-y-0 right-0 z-[1] w-10 md:-right-12 md:w-16"
						style={{
							background: "linear-gradient(to left, var(--background) 0%, transparent 100%)",
						}}
					/>

					<div
						className="scrollbar-hide -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 md:-mx-12 md:gap-5 md:px-12"
						style={{ scrollPaddingLeft: "1rem" }}
					>
						{sortedYears.map(([year, count], i) => {
							const pinnacle = pinnacleByYear.get(year);
							const resolvedPath = pinnacle?.posterPath ?? enrichedPosters.get(year) ?? null;
							const posterUrl = resolvedPath ? tmdbPosterUrl(resolvedPath, "md") : null;
							const isPeak = year === peakYear;

							return (
								<Link
									key={year}
									href={`/stats/year/${year}`}
									className="group w-[180px] flex-shrink-0 snap-start md:w-[220px]"
									style={{ animation: `fadeUp 0.4s ease-out ${0.05 + i * 0.05}s backwards` }}
								>
									<div
										className={`relative aspect-[2/3] overflow-hidden border bg-panel transition-all group-hover:-translate-y-1 ${
											isPeak
												? "border-brand/50 group-hover:border-brand"
												: "border-rule group-hover:border-brand"
										}`}
									>
										{posterUrl ? (
											// biome-ignore lint/performance/noImgElement: remote TMDB URL
											<img
												src={posterUrl}
												alt={pinnacle?.title ?? String(year)}
												className={`h-full w-full object-cover transition-all duration-500 group-hover:scale-[1.03] ${
													isPeak ? "grayscale-0" : "grayscale-[0.35] group-hover:grayscale-0"
												}`}
												loading="lazy"
											/>
										) : (
											<div className="flex h-full w-full items-center justify-center bg-panel-2 font-serif text-6xl text-ink-faint tabular-nums">
												{year}
											</div>
										)}

										{/* Bottom gradient + year overlay */}
										<div
											className="absolute inset-x-0 bottom-0 h-3/5"
											style={{
												background:
													"linear-gradient(to top, rgba(11,11,13,0.95) 0%, rgba(11,11,13,0.5) 60%, transparent 100%)",
											}}
										/>
										<div className="absolute right-0 bottom-0 left-0 px-3 pb-3">
											<div className="font-serif text-4xl font-medium text-ink tabular-nums md:text-5xl">
												{year}
											</div>
										</div>

										{/* Peak ribbon */}
										{isPeak && (
											<div className="absolute top-2 left-2 border border-brand/50 bg-[rgba(11,11,13,0.85)] px-2 py-0.5 font-mono text-[9px] tracking-[0.2em] text-brand uppercase backdrop-blur-sm">
												Peak
											</div>
										)}

										{/* Play count top-right */}
										<div className="absolute top-2 right-2 border border-rule bg-[rgba(11,11,13,0.85)] px-2 py-0.5 font-mono text-[10px] tracking-[0.15em] text-ink uppercase backdrop-blur-sm">
											{count}
										</div>
									</div>

									{/* Under-card meta — pinnacle title */}
									{pinnacle?.title ? (
										<p className="mt-3 line-clamp-1 font-serif text-sm italic text-ink-dim group-hover:text-brand-ink">
											Highlight · {pinnacle.title}
										</p>
									) : (
										<p className="mt-3 font-mono text-[10px] tracking-[0.18em] text-ink-faint uppercase">
											{count} {count === 1 ? "play" : "plays"}
										</p>
									)}
								</Link>
							);
						})}
					</div>
				</div>
			</section>
		</AnimateIn>
	);
}
