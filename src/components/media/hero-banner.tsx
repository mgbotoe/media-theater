"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useRef } from "react";
import { RatingPills } from "@/components/media/rating-badge";
import { HeroRdBadge } from "@/components/media/rd-badge";
import { TrailerEmbed } from "@/components/media/trailer-embed";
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
	trailerUrl: string | null;
	directors: { id: number; name: string }[];
}

interface HeroBannerProps {
	candidates: HeroCandidate[];
}

/** Normalize each source rating to 0-100 then average = CineVault score. */
function cineVaultScore(ratings: Rating[]): number | null {
	const normalized = ratings
		.map((r) => {
			if (r.value === null || r.value === undefined) return null;
			switch (r.source) {
				case "imdb":
					return r.value * 10;
				case "letterboxd":
					return r.value * 20;
				case "tomatoes":
				case "metacritic":
				case "trakt":
				case "tmdb":
				case "rogerebert":
				case "myanimelist":
					return r.value;
				default:
					return null;
			}
		})
		.filter((v): v is number => v !== null && Number.isFinite(v));
	if (normalized.length === 0) return null;
	return Math.round(normalized.reduce((s, v) => s + v, 0) / normalized.length);
}

const REEL_DATE_FMT: Intl.DateTimeFormatOptions = {
	year: "numeric",
	month: "short",
	day: "2-digit",
};

/**
 * Editorial hero — subject-right composition, ember-tinted radial vignette,
 * single CineVault score primary, source ratings demoted to secondary strip.
 *
 * Preserves: HeroCandidate contract, hourly seeding, diary-aware unwatched pick,
 * logo fallback to Fraunces display type, HeroRdBadge, RatingPills.
 */
export function HeroBanner({ candidates }: HeroBannerProps) {
	const { entries, loaded } = useDiary();

	// Stable hourly seed — captured once on mount
	const hourlySeedRef = useRef(Math.floor(Date.now() / 3600000));
	// Stable reel date — captured once on mount to avoid hydration drift
	const reelDateRef = useRef(new Date().toLocaleDateString("en-US", REEL_DATE_FMT).toUpperCase());
	// Once we've picked, don't re-pick (prevents flicker)
	const pickedRef = useRef<HeroCandidate | null>(null);

	const hero = useMemo(() => {
		if (candidates.length === 0) return null;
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
			<section className="relative h-[88vh] min-h-[560px] w-full animate-pulse overflow-hidden bg-background md:h-[94vh]" />
		);
	}

	const score = cineVaultScore(hero.ratings);

	return (
		<section className="group/hero relative h-[88vh] min-h-[560px] w-full overflow-hidden md:h-[94vh]">
			{/* Backdrop — subject ideally sits right side */}
			{hero.backdropUrl && (
				<div className="absolute inset-0">
					<Image
						src={hero.backdropUrl}
						alt={hero.title}
						fill
						sizes="100vw"
						className="object-cover object-[65%_center] transition-transform duration-[14s] ease-out will-change-transform group-hover/hero:scale-[1.03]"
						priority
					/>
				</div>
			)}

			{/* Cinema grade — editorial gradient, ember-tinted bottom-left scrim */}
			<div
				className="absolute inset-0"
				style={{
					background: [
						"linear-gradient(to top, var(--background) 0%, color-mix(in oklch, var(--background), transparent 25%) 25%, color-mix(in oklch, var(--background), transparent 65%) 55%, transparent 100%)",
						"linear-gradient(to right, var(--background) 0%, color-mix(in oklch, var(--background), transparent 30%) 30%, transparent 65%)",
					].join(", "),
				}}
			/>

			{/* Radial vignette — ember tint carved into bottom-left */}
			<div
				className="pointer-events-none absolute bottom-0 left-0 h-[600px] w-[700px] blur-[90px] md:h-[780px] md:w-[900px]"
				style={{
					background:
						"radial-gradient(ellipse at bottom left, color-mix(in oklch, var(--brand) 18%, transparent) 0%, transparent 65%)",
				}}
			/>

			{/* Side label — editorial film metadata */}
			<div className="pointer-events-none absolute top-1/2 right-5 hidden -translate-y-1/2 rotate-90 origin-right font-mono text-[10px] tracking-[0.3em] text-ink-faint uppercase lg:block">
				<span className="text-brand-ink">Reel 01</span>
				<span className="mx-3 text-ink-whisper">·</span>
				<span>Homepage</span>
				<span className="mx-3 text-ink-whisper">·</span>
				<span>{reelDateRef.current}</span>
			</div>

			{/* Info column — left third on desktop, full width on mobile */}
			<div className="relative z-10 flex h-full items-end">
				<div className="w-full max-w-[560px] px-6 pb-12 md:px-14 md:pb-20">
					{/* Tier 1 — editorial eyebrow */}
					<div className="mb-5 flex items-center gap-2.5 font-mono text-[11px] tracking-[0.2em] text-ink-dim uppercase">
						<span className="text-brand">●</span>
						<span>Tonight's recommendation</span>
						<span className="h-px w-6 bg-rule" />
						{hero.runtime && <span>Runtime · {hero.runtime}</span>}
					</div>

					{/* Title — logo or Fraunces display */}
					{hero.logoUrl ? (
						<Image
							src={hero.logoUrl}
							alt={hero.title}
							width={480}
							height={160}
							className="max-h-[72px] w-auto max-w-[360px] object-contain drop-shadow-[0_2px_16px_rgba(0,0,0,0.7)] md:max-h-[110px] md:max-w-[440px]"
						/>
					) : (
						<h1 className="font-serif text-5xl font-medium leading-[0.9] tracking-[-0.02em] text-ink md:text-7xl">
							{hero.title}
						</h1>
					)}

					{/* Tier 2 — metaline (year · genres) */}
					<div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] tracking-[0.16em] text-ink-dim uppercase">
						{hero.releaseYear && <span>{hero.releaseYear}</span>}
						{hero.releaseYear && hero.genreNames.length > 0 && (
							<span className="text-ink-whisper">/</span>
						)}
						{hero.genreNames.slice(0, 2).map((g, i) => (
							<span key={g} className="flex items-center gap-3">
								{i > 0 && <span className="text-ink-whisper">·</span>}
								{g}
							</span>
						))}
					</div>

					{/* Director credit — serif italic, linked to person pages */}
					{hero.directors.length > 0 && (
						<div className="mt-3 font-serif text-[15px] italic text-ink-dim md:text-base">
							<span className="font-mono text-[10px] tracking-[0.18em] text-ink-faint uppercase not-italic">
								Directed by{" "}
							</span>
							{hero.directors.slice(0, 2).map((d, i) => (
								<span key={d.id}>
									{i > 0 && <span className="text-ink-whisper">{" · "}</span>}
									<Link
										href={`/person/${d.id}`}
										className="text-ink transition-colors hover:text-brand-ink"
									>
										{d.name}
									</Link>
								</span>
							))}
						</div>
					)}

					{/* Synopsis — italic lead + body */}
					<p className="mt-4 line-clamp-3 max-w-[50ch] text-[14px] leading-[1.65] text-ink-2 md:mt-5 md:text-[15px]">
						{hero.overview}
					</p>

					{/* Tier 2b — primary CineVault score + live indicator */}
					<div className="mt-6 flex items-end gap-8 md:mt-8">
						{score !== null && (
							<div>
								<div className="font-mono text-[10px] tracking-[0.18em] text-ink-faint uppercase">
									CineVault
								</div>
								<div className="mt-1 font-serif text-5xl font-medium leading-none text-brand-ink tabular-nums md:text-6xl">
									{score}
								</div>
							</div>
						)}
						<div className="pb-1">
							<div className="font-mono text-[10px] tracking-[0.18em] text-ink-faint uppercase">
								Availability
							</div>
							<div className="mt-2">
								<HeroRdBadge titleId={hero.titleId} />
							</div>
						</div>
					</div>

					{/* Tier 3 — source ratings demoted to compact mono strip */}
					{hero.ratings.length > 0 && (
						<RatingPills ratings={hero.ratings} className="mt-5 !gap-1.5 opacity-75" />
					)}

					{/* CTAs — primary dossier + ghost trailer (prototype parity) */}
					<div className="mt-8 flex flex-wrap items-center gap-3">
						<Link
							href={`/title/${hero.titleId}`}
							className="inline-flex items-center gap-2 border border-brand bg-brand px-6 py-3 font-mono text-[11px] tracking-[0.2em] text-background uppercase transition-all duration-200 hover:brightness-110"
						>
							<svg
								width="10"
								height="10"
								viewBox="0 0 10 10"
								aria-hidden="true"
								className="fill-current"
							>
								<polygon points="2,1 9,5 2,9" />
							</svg>
							Open the dossier
						</Link>
						{hero.trailerUrl && <TrailerEmbed trailerUrl={hero.trailerUrl} />}
					</div>
				</div>
			</div>
		</section>
	);
}
