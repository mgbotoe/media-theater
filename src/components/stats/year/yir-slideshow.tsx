"use client";

import { X } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useMemo, useState } from "react";

import { tmdbBackdropUrl, tmdbPosterUrl, tmdbProfileUrl } from "@/lib/constants";
import type { YearStats } from "./compute-year-stats";

interface YirSlideshowProps {
	year: number;
	stats: YearStats;
	aiReview: {
		personality_type?: string;
		one_liner?: string;
	} | null;
	onClose: () => void;
}

const SLIDE_DURATION_MS = 6500;

type SlideKind =
	| "title"
	| "hours"
	| "director"
	| "genre"
	| "top"
	| "personality"
	| "closer";

/**
 * YIR slideshow — Instagram Stories-style auto-advance reel of the year's
 * highlights. Fullscreen overlay. Tap center to pause; tap left/right to
 * navigate; ESC or close button to dismiss.
 *
 * 7 slides: title → hours → director → genre → top → personality → closer.
 */
export function YirSlideshow({ year, stats, aiReview, onClose }: YirSlideshowProps) {
	const slides = useMemo<SlideKind[]>(() => {
		const s: SlideKind[] = ["title", "hours"];
		if (stats.directorData[0]) s.push("director");
		if (stats.sortedGenres[0]) s.push("genre");
		if (stats.top10[0]) s.push("top");
		if (aiReview?.one_liner || aiReview?.personality_type) s.push("personality");
		s.push("closer");
		return s;
	}, [stats, aiReview]);

	const [index, setIndex] = useState(0);
	const [paused, setPaused] = useState(false);

	const go = useCallback(
		(delta: number) => {
			setIndex((i) => Math.max(0, Math.min(slides.length - 1, i + delta)));
		},
		[slides.length],
	);

	// Auto-advance
	useEffect(() => {
		if (paused) return;
		if (index >= slides.length - 1) return;
		const t = setTimeout(() => setIndex((i) => i + 1), SLIDE_DURATION_MS);
		return () => clearTimeout(t);
	}, [index, paused, slides.length]);

	// Keyboard controls
	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			if (e.key === "Escape") onClose();
			else if (e.key === "ArrowLeft") go(-1);
			else if (e.key === "ArrowRight") go(1);
			else if (e.key === " ") {
				e.preventDefault();
				setPaused((p) => !p);
			}
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [go, onClose]);

	// Tap zone handler
	const handleZoneTap = useCallback(
		(zone: "left" | "center" | "right") => {
			if (zone === "left") go(-1);
			else if (zone === "right") go(1);
			else setPaused((p) => !p);
		},
		[go],
	);

	const kind = slides[index];

	return (
		<div
			className="fixed inset-0 z-[9999] bg-background"
			role="dialog"
			aria-label={`Year in Review ${year} slideshow`}
		>
			{/* Progress pips */}
			<div className="absolute top-0 right-0 left-0 z-10 flex gap-1.5 px-4 pt-4">
				{slides.map((_, i) => (
					<div
						key={i}
						className="h-[2px] flex-1 overflow-hidden rounded-sm bg-ink-whisper"
					>
						<div
							className="h-full bg-brand-ink"
							style={{
								width: i < index ? "100%" : i === index ? undefined : "0%",
								animation:
									i === index
										? `yir-pip-fill ${SLIDE_DURATION_MS}ms linear forwards`
										: undefined,
								animationPlayState: paused && i === index ? "paused" : "running",
							}}
						/>
					</div>
				))}
			</div>

			{/* Close */}
			<button
				type="button"
				onClick={onClose}
				aria-label="Close"
				className="absolute top-4 right-4 z-20 flex h-9 w-9 items-center justify-center rounded-sm border border-rule bg-background text-ink-dim transition-colors hover:border-ink-dim hover:text-ink"
			>
				<X className="h-4 w-4" />
			</button>

			{/* Tap zones */}
			<button
				type="button"
				aria-label="Previous slide"
				onClick={() => handleZoneTap("left")}
				className="absolute top-0 bottom-0 left-0 z-5 w-1/5 cursor-w-resize"
			/>
			<button
				type="button"
				aria-label="Pause or play"
				onClick={() => handleZoneTap("center")}
				className="absolute top-0 right-1/5 bottom-0 left-1/5 z-5"
			/>
			<button
				type="button"
				aria-label="Next slide"
				onClick={() => handleZoneTap("right")}
				className="absolute top-0 right-0 bottom-0 z-5 w-1/5 cursor-e-resize"
			/>

			{/* Slide stage */}
			<div className="relative z-0 flex min-h-screen flex-col items-center justify-center px-6 py-20 md:px-14">
				<Slide kind={kind} year={year} stats={stats} aiReview={aiReview} />
			</div>

			{/* Footer meta */}
			<div className="absolute right-0 bottom-4 left-0 z-10 flex items-center justify-between px-6 font-mono text-[10px] tracking-[0.2em] text-ink-faint uppercase md:px-14">
				<span>Annual Review · {year}</span>
				<span className="tabular-nums">
					{String(index + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}
				</span>
				<span>{paused ? "Tap center to resume" : "Tap center to pause"}</span>
			</div>

			<style jsx>{`
				@keyframes yir-pip-fill {
					from { width: 0%; }
					to { width: 100%; }
				}
				@media (prefers-reduced-motion: reduce) {
					div[style*="yir-pip-fill"] { width: 100% !important; animation: none !important; }
				}
			`}</style>
		</div>
	);
}

function Slide({
	kind,
	year,
	stats,
	aiReview,
}: {
	kind: SlideKind;
	year: number;
	stats: YearStats;
	aiReview: YirSlideshowProps["aiReview"];
}) {
	if (kind === "title") return <TitleSlide year={year} stats={stats} />;
	if (kind === "hours") return <HoursSlide stats={stats} />;
	if (kind === "director") return <DirectorSlide stats={stats} />;
	if (kind === "genre") return <GenreSlide stats={stats} />;
	if (kind === "top") return <TopSlide stats={stats} />;
	if (kind === "personality") return <PersonalitySlide aiReview={aiReview} />;
	return <CloserSlide year={year} />;
}

function TitleSlide({ year, stats }: { year: number; stats: YearStats }) {
	const posters = [...stats.enrichedMap.values()]
		.filter((e) => e.posterPath)
		.slice(0, 6);
	return (
		<div className="relative mx-auto flex w-full max-w-[900px] flex-col items-center">
			<div className="pointer-events-none absolute inset-0 -z-10">
				{posters.map((p, i) => (
					<div
						key={p.titleId}
						className="absolute h-[260px] w-[180px] overflow-hidden rounded-sm opacity-30 shadow-[0_20px_60px_rgba(0,0,0,0.5)]"
						style={{
							left: `${10 + i * 14}%`,
							top: `${8 + (i % 3) * 25}%`,
							transform: `rotate(${-10 + i * 4}deg)`,
						}}
					>
						<Image
							src={tmdbPosterUrl(p.posterPath, "md")!}
							alt=""
							fill
							sizes="180px"
							className="object-cover"
						/>
					</div>
				))}
			</div>
			<div className="mb-8 flex items-center gap-3 font-mono text-[11px] tracking-[0.24em] text-brand-ink uppercase">
				<span className="h-px w-10 bg-rule" />
				<span>Your year in film</span>
				<span className="h-px w-10 bg-rule" />
			</div>
			<h1 className="font-serif text-[10rem] font-medium leading-[0.85] tracking-[-0.04em] text-ink tabular-nums md:text-[16rem]">
				{year}
			</h1>
			<p className="mt-2 font-serif text-3xl italic text-ink-2 md:text-5xl">a private reel.</p>
		</div>
	);
}

function HoursSlide({ stats }: { stats: YearStats }) {
	return (
		<div className="text-center">
			<div className="mb-6 font-mono text-[11px] tracking-[0.24em] text-ink-faint uppercase">
				01 · How much
			</div>
			<p className="font-serif text-3xl italic text-ink-2 md:text-4xl">You spent</p>
			<div className="font-serif text-[10rem] font-medium leading-[0.85] tracking-[-0.04em] text-brand-ink tabular-nums md:text-[18rem]">
				{stats.totalHours.toLocaleString()}
			</div>
			<p className="font-serif text-3xl italic text-ink-2 md:text-5xl">hours in the dark.</p>
			<div className="mt-10 font-mono text-[11px] tracking-[0.2em] text-ink-dim uppercase">
				That&apos;s{" "}
				<span className="text-brand-ink tabular-nums">
					{Math.round(stats.totalHours / 24)} full days
				</span>{" "}
				· <span className="text-ink tabular-nums">{stats.totalPlays.toLocaleString()} plays</span>
			</div>
		</div>
	);
}

function DirectorSlide({ stats }: { stats: YearStats }) {
	const d = stats.directorData[0];
	const filmography = stats.directorData.slice(0, 1).flatMap((dd) =>
		[...stats.enrichedMap.values()].filter(
			(e) =>
				e.directors?.some((x: { name: string }) => x.name === dd.name) && e.posterPath,
		),
	);
	return (
		<div className="grid w-full max-w-[1100px] grid-cols-1 items-center gap-12 md:grid-cols-2">
			<div>
				<div className="mb-10 font-mono text-[11px] tracking-[0.24em] text-ink-faint uppercase">
					02 · Your director of the year
				</div>
				<p className="font-serif text-xl italic text-ink-dim md:text-2xl">
					You returned, again and again, to
				</p>
				<div className="mt-3 font-serif text-6xl font-medium leading-[0.95] tracking-[-0.02em] text-ink md:text-8xl">
					{d.name.split(" ")[0]}
					<br />
					<em className="italic text-brand">{d.name.split(" ").slice(1).join(" ")}.</em>
				</div>
				<div className="mt-8 font-mono text-[11px] tracking-[0.2em] text-ink-dim uppercase tabular-nums">
					{d.count} watches
				</div>
			</div>
			<div className="flex gap-3">
				{filmography.slice(0, 4).map((f, i) => (
					<div
						key={f.titleId}
						className="aspect-[2/3] flex-1 overflow-hidden rounded-sm shadow-[0_20px_60px_rgba(0,0,0,0.5)]"
						style={{ transform: `translateY(${i % 2 === 0 ? "-12px" : "12px"})` }}
					>
						<Image
							src={tmdbPosterUrl(f.posterPath, "md")!}
							alt=""
							width={200}
							height={300}
							className="h-full w-full object-cover"
						/>
					</div>
				))}
				{filmography.length === 0 && d.profilePath && (
					<div className="mx-auto aspect-[2/3] w-[260px] overflow-hidden rounded-sm shadow-[0_20px_60px_rgba(0,0,0,0.5)]">
						<Image
							src={tmdbProfileUrl(d.profilePath, "md")!}
							alt={d.name}
							width={260}
							height={390}
							className="h-full w-full object-cover"
						/>
					</div>
				)}
			</div>
		</div>
	);
}

function GenreSlide({ stats }: { stats: YearStats }) {
	const [top, second, third] = stats.sortedGenres;
	return (
		<div className="text-center">
			<div className="mb-8 font-mono text-[11px] tracking-[0.24em] text-ink-faint uppercase">
				03 · Your spectrum
			</div>
			<p className="mb-4 font-serif text-2xl italic text-ink-dim md:text-3xl">
				The colors you painted your nights with:
			</p>
			<div className="font-serif text-7xl font-medium leading-[1.05] tracking-[-0.02em] text-ink md:text-9xl">
				<em className="italic text-brand">{top[0]}.</em>
			</div>
			<div className="mt-6 flex flex-wrap items-baseline justify-center gap-x-6 gap-y-2 font-serif text-2xl italic text-ink-2 md:text-4xl">
				{second && <span>then {second[0]},</span>}
				{third && <span>then {third[0]}.</span>}
			</div>
			<div className="mt-10 font-mono text-[11px] tracking-[0.2em] text-ink-dim uppercase tabular-nums">
				{top[1]} titles in {top[0].toLowerCase()}
			</div>
		</div>
	);
}

function TopSlide({ stats }: { stats: YearStats }) {
	const top = stats.top10[0];
	const enriched = stats.enrichedMap.get(top.entry.titleId);
	return (
		<div className="grid w-full max-w-[1000px] grid-cols-1 items-center gap-12 md:grid-cols-[auto_1fr]">
			{enriched?.posterPath && (
				<div className="mx-auto aspect-[2/3] w-[220px] overflow-hidden rounded-sm shadow-[0_30px_80px_rgba(0,0,0,0.6)] md:w-[300px]">
					<Image
						src={tmdbPosterUrl(enriched.posterPath, "lg")!}
						alt=""
						width={300}
						height={450}
						className="h-full w-full object-cover"
					/>
				</div>
			)}
			<div>
				<div className="mb-8 font-mono text-[11px] tracking-[0.24em] text-ink-faint uppercase">
					04 · Your most-played
				</div>
				<p className="font-serif text-xl italic text-ink-dim md:text-2xl">You kept coming back to</p>
				<h2 className="mt-3 font-serif text-5xl font-medium leading-[0.95] tracking-[-0.02em] text-ink md:text-7xl">
					{top.entry.title}
				</h2>
				<div className="mt-8 flex items-end gap-6 font-mono text-[11px] tracking-[0.2em] text-ink-dim uppercase">
					<div>
						<div className="text-ink-faint">Watches</div>
						<div className="mt-1 font-serif text-4xl font-medium text-brand-ink tabular-nums">
							{top.count}
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}

function PersonalitySlide({ aiReview }: { aiReview: YirSlideshowProps["aiReview"] }) {
	const line = aiReview?.one_liner || aiReview?.personality_type || "";
	return (
		<div className="mx-auto max-w-[900px] text-center">
			<div className="mb-10 font-mono text-[11px] tracking-[0.24em] text-ink-faint uppercase">
				05 · Your verdict
			</div>
			<p className="font-serif text-xl italic text-ink-dim md:text-2xl">You are —</p>
			<p className="mt-6 font-serif text-4xl font-medium leading-[1.15] tracking-[-0.015em] text-ink md:text-6xl">
				<em className="italic text-brand-ink">&ldquo;{line}&rdquo;</em>
			</p>
		</div>
	);
}

function CloserSlide({ year }: { year: number }) {
	return (
		<div className="text-center">
			<div className="mb-10 font-mono text-[11px] tracking-[0.28em] text-ink-faint uppercase">
				End of reel
			</div>
			<h2 className="font-serif text-8xl font-medium leading-[0.85] tracking-[-0.03em] text-ink tabular-nums md:text-[14rem]">
				{year}
			</h2>
			<p className="mt-4 font-serif text-3xl italic text-ink-2 md:text-5xl">
				— a year <em className="text-brand">lit</em>.
			</p>
			<p className="mt-14 font-mono text-[11px] tracking-[0.2em] text-ink-dim uppercase">
				Scroll below for the full reel
			</p>
		</div>
	);
}
