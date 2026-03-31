"use client";

import { Play } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useMemo, useRef } from "react";
import { RatingPills } from "@/components/media/rating-badge";
import { HeroRdBadge } from "@/components/media/rd-badge";
import { useDiary } from "@/lib/hooks/use-diary";
import type { Rating } from "@/types/media";

export interface HeroCandidate {
	titleId: string;
	title: string;
	overview: string;
	backdropUrl: string | null;
	releaseYear: string | null;
	runtime: string | null;
	genreNames: string[];
	ratings: Rating[];
	logoUrl: string | null;
}

interface HeroBannerProps {
	candidates: HeroCandidate[];
}

/**
 * Client-side hero banner that picks the first unwatched candidate.
 * Falls back to the first candidate if all are watched.
 */
export function HeroBanner({ candidates }: HeroBannerProps) {
	const { entries, loaded } = useDiary();

	// Stable hourly seed — captured once on mount, not recalculated per memo run
	const hourlySeedRef = useRef(Math.floor(Date.now() / 3600000));

	// Pick hero once diary IDs are available (or if no auth, immediately).
	// Using a ref prevents re-picking when entries update after initial selection.
	const pickedRef = useRef<HeroCandidate | null>(null);

	const hero = useMemo(() => {
		if (candidates.length === 0) return null;

		// Once we've picked, don't re-pick (prevents flicker)
		if (pickedRef.current) return pickedRef.current;

		// Wait for diary to load before picking (avoids pick→re-pick flicker)
		if (!loaded) return null;

		const hourlySeed = hourlySeedRef.current;
		const watchedIds = new Set(entries.map((e) => e.titleId));
		const unwatched = candidates.filter((c) => !watchedIds.has(c.titleId));

		const pool = unwatched.length > 0 ? unwatched : candidates;
		const pick = pool[hourlySeed % pool.length];
		pickedRef.current = pick;
		return pick;
	}, [candidates, entries, loaded]);

	if (!hero) {
		return (
			<section className="relative h-[85vh] min-h-[520px] w-full animate-pulse overflow-hidden bg-surface md:h-[92vh] md:min-h-[600px]" />
		);
	}

	return (
		<section className="group/hero relative h-[85vh] min-h-[520px] w-full overflow-hidden md:h-[92vh] md:min-h-[600px]">
			{hero.backdropUrl && (
				<div className="absolute inset-0">
					<Image
						src={hero.backdropUrl}
						alt={hero.title}
						fill
						sizes="100vw"
						className="object-cover transition-transform duration-[14s] ease-out will-change-transform group-hover/hero:scale-[1.04]"
						priority
					/>
				</div>
			)}

			<div
				className="absolute inset-0"
				style={{
					background: [
						"linear-gradient(to top, var(--background) 0%, var(--cinema-overlay-medium) 35%, var(--cinema-overlay-subtle) 60%, transparent 100%)",
						"linear-gradient(to right, var(--cinema-overlay-medium) 0%, var(--cinema-overlay-subtle) 45%, transparent 70%)",
					].join(", "),
				}}
			/>

			<div
				className="pointer-events-none absolute bottom-0 left-0 h-[400px] w-[400px] blur-[80px] md:h-[500px] md:w-[600px]"
				style={{
					background:
						"radial-gradient(ellipse at bottom left, var(--accent-purple-glow), transparent 70%)",
				}}
			/>

			{/* Glass info panel */}
			<div className="absolute bottom-8 left-4 z-10 max-w-[calc(100%-2rem)] rounded-[20px] border border-white/[0.06] bg-[var(--glass-bg)] px-5 py-5 shadow-[0_20px_60px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.03)] backdrop-blur-[36px] backdrop-saturate-[1.3] transition-all duration-[400ms] ease-out hover:-translate-y-1 hover:shadow-[0_28px_72px_rgba(0,0,0,0.5),0_0_40px_var(--accent-purple-glow),inset_0_1px_0_rgba(255,255,255,0.04)] sm:max-w-[380px] md:bottom-[72px] md:left-12 md:max-w-[540px] md:px-8 md:py-7">
				<div className="mb-2 flex flex-wrap items-center gap-1.5 md:mb-3 md:gap-2">
					<span className="rounded-md bg-accent-red px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.5px] text-white">
						★ Trending
					</span>
					{hero.releaseYear && (
						<span className="rounded-md border border-border/40 bg-surface-secondary/60 px-3 py-1 text-[11px] font-semibold text-text-secondary">
							{hero.releaseYear}
						</span>
					)}
					{hero.runtime && (
						<span className="rounded-md border border-border/40 bg-surface-secondary/60 px-3 py-1 text-[11px] font-semibold text-text-secondary">
							{hero.runtime}
						</span>
					)}
					<HeroRdBadge titleId={hero.titleId} />
				</div>

				{hero.logoUrl ? (
					<Image
						src={hero.logoUrl}
						alt={hero.title}
						width={400}
						height={120}
						className="max-h-[60px] w-auto max-w-[320px] object-contain drop-shadow-[0_2px_12px_rgba(0,0,0,0.6)] md:max-h-[80px] md:max-w-[380px]"
					/>
				) : (
					<h1 className="font-heading text-2xl font-bold leading-[1.1] md:text-[40px]">
						{hero.title}
					</h1>
				)}

				<p className="mt-1 text-[13px] text-text-muted md:mt-1.5">{hero.genreNames.join(", ")}</p>

				{/* Multi-source ratings */}
				<RatingPills ratings={hero.ratings} className="mt-2 md:mt-2.5" />

				<p className="mt-2 line-clamp-2 text-[13px] leading-[1.6] text-text-secondary md:mt-3 md:text-sm md:leading-[1.65] md:line-clamp-3">
					{hero.overview}
				</p>

				<div className="mt-3 md:mt-5">
					<Link
						href={`/title/${hero.titleId}`}
						className="inline-flex items-center gap-2 rounded-[10px] bg-accent-red px-5 py-2.5 text-[13px] font-semibold text-white shadow-[0_4px_16px_var(--accent-red-glow)] transition-all duration-250 hover:-translate-y-0.5 hover:bg-[#ff6b75] hover:shadow-[0_8px_28px_var(--accent-red-glow)] active:scale-[0.97] md:px-[26px] md:py-[11px]"
					>
						<Play className="h-3.5 w-3.5 fill-current" />
						View Details
					</Link>
				</div>
			</div>
		</section>
	);
}
