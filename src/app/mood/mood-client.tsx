"use client";

import { Dices, Film, Loader2, Tv } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { PosterFallback } from "@/components/media/poster-fallback";
import { ScoreRing } from "@/components/ui/score-ring";
import { tmdbPosterUrl } from "@/lib/constants";
import { useDiary } from "@/lib/hooks/use-diary";
import { ANIME_MOOD_LIST, ANIME_MOODS, GENERAL_MOODS, MOODS } from "@/lib/moods";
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

/** Hue per mood — drives subtle ambient wash on each card. */
const MOOD_HUE: Record<string, number> = {
	"adrenaline-rush": 18,
	"need-a-laugh": 50,
	"feel-good-cry": 290,
	"mind-bending": 260,
	"scare-me": 10,
	romantic: 345,
	"epic-adventure": 30,
	"mystery-thriller": 240,
	"deep-drama": 320,
	"feel-good-vibes": 70,
	"late-night-chill": 220,
	"family-friendly": 130,
	"shonen-power-hour": 20,
	"cozy-slice-of-life": 180,
	"mind-bending-anime": 260,
	"emotional-devastation": 300,
	"isekai-adventure": 160,
};

interface MoodClientProps {
	initialMood?: string;
}

export function MoodClient({ initialMood }: MoodClientProps) {
	const { entries } = useDiary();
	const [selectedMood, setSelectedMood] = useState<string | null>(null);
	const [recommendations, setRecommendations] = useState<RecommendationCard[]>([]);
	const [roulettePick, setRoulettePick] = useState<RoulettePick | null>(null);
	const [loading, setLoading] = useState(false);
	const [rouletteLoading, setRouletteLoading] = useState(false);
	const [dubOnly, setDubOnly] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const autoTriggered = useRef(false);

	// Auto-trigger from ?q= param
	useEffect(() => {
		if (autoTriggered.current || !initialMood) return;
		autoTriggered.current = true;
		const match = MOODS.find(
			(m) =>
				m.value === initialMood ||
				m.label.toLowerCase().includes(initialMood.toLowerCase()) ||
				m.value.includes(initialMood.toLowerCase()),
		);
		if (match) handleMoodSelect(match.value);
	}, [initialMood]);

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
			if (!res.ok) throw new Error("Failed");
			const data = await res.json();
			const watchedIds = new Set(entries.map((e) => e.titleId));
			const filtered = (data.recommendations ?? []).filter(
				(r: RecommendationCard) => !watchedIds.has(r.id),
			);
			setRecommendations(filtered);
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
			const watchedIds = new Set(entries.map((e) => e.titleId));

			// Try up to 2 times to get an unwatched pick
			for (let attempt = 0; attempt < 2; attempt++) {
				const res = await fetch("/api/ai/roulette", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ mood: selectedMood, dubOnly }),
				});
				if (!res.ok) throw new Error("Failed");
				const data = await res.json();
				const pick = data.pick ?? null;
				if (!pick || !watchedIds.has(pick.id)) {
					setRoulettePick(pick);
					break;
				}
				if (attempt === 1) setRoulettePick(pick); // give up, show it anyway
			}
		} catch {
			setError("AI couldn't pick a title. Try again!");
		} finally {
			setRouletteLoading(false);
		}
	}

	const selectedMoodData = MOODS.find((m) => m.value === selectedMood);
	const isAnimeMood = selectedMood ? ANIME_MOODS.has(selectedMood) : false;

	return (
		<div className="relative min-h-screen">
			<div className="mx-auto max-w-[1400px] px-4 py-12 md:px-12 md:py-16">
				{/* ── Editorial header ── */}
				<div className="mb-12 max-w-[680px] md:mb-16">
					<div className="mb-5 flex items-center gap-2.5 font-mono text-[11px] tracking-[0.2em] text-ink-dim uppercase">
						<span className="text-brand-ink">/03/</span>
						<span>The Mood Room</span>
					</div>
					<h1 className="font-serif text-5xl font-medium leading-[0.95] tracking-[-0.025em] text-ink md:text-7xl">
						Tonight you feel
						<em className="italic text-brand"> __?</em>
					</h1>
					<p className="mt-5 font-serif text-lg italic text-ink-dim md:text-xl">
						Pick the shape of the evening. We&apos;ll handle the rest.
					</p>
				</div>

				{/* ── Surprise Me — prominent primary action at the top ── */}
				<div className="mb-12 flex flex-col items-start gap-5 border-y border-rule py-8 md:mb-16 md:flex-row md:items-center md:justify-between md:gap-10 md:py-10">
					<div>
						<div className="mb-2 font-mono text-[11px] tracking-[0.22em] text-brand-ink uppercase">
							In a rush?
						</div>
						<p className="font-serif text-2xl font-medium leading-tight tracking-[-0.015em] text-ink md:text-3xl">
							Roll the dice — we&apos;ll pick something
							<em className="italic text-brand-ink"> just right.</em>
						</p>
					</div>
					<div className="flex flex-col items-start gap-2 md:items-end">
						<button
							type="button"
							onClick={handleRoulette}
							disabled={rouletteLoading}
							className="inline-flex items-center gap-3 rounded-sm border border-brand bg-brand px-7 py-4 font-mono text-[12px] tracking-[0.22em] text-background uppercase transition-all duration-200 hover:brightness-110 disabled:opacity-60 md:text-[13px]"
						>
							{rouletteLoading ? (
								<Loader2 className="h-5 w-5 animate-spin" />
							) : (
								<Dices className="h-5 w-5" />
							)}
							Surprise me
							<span className="text-background/70">→</span>
						</button>
						{isAnimeMood && (
							<label className="flex cursor-pointer items-center gap-2 font-mono text-[10px] tracking-[0.14em] text-ink-faint uppercase">
								<input
									type="checkbox"
									checked={dubOnly}
									onChange={(e) => setDubOnly(e.target.checked)}
									className="h-3.5 w-3.5 rounded-sm border-rule accent-[var(--brand)]"
								/>
								Dubbed only
							</label>
						)}
					</div>
				</div>

				{/* ── Mood section eyebrow ── */}
				<div className="mb-6 flex items-center gap-3">
					<span className="font-mono text-[10px] tracking-[0.2em] text-ink-faint uppercase">
						Or pick a mood
					</span>
					<div className="h-px flex-1 bg-rule" />
				</div>

				{/* ── Mood grid — editorial ambient cards ── */}
				<div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
					{GENERAL_MOODS.map((mood, i) => (
						<MoodButton
							key={mood.value}
							mood={mood}
							index={i}
							isSelected={selectedMood === mood.value}
							loading={loading}
							onSelect={handleMoodSelect}
						/>
					))}
				</div>

				{/* ── Anime moods — distinct editorial block ── */}
				<div className="mt-10 mb-12">
					<div className="mb-4 flex items-center gap-3">
						<span className="font-mono text-[10px] tracking-[0.2em] text-ink-faint uppercase">
							Anime Room
						</span>
						<div className="h-px flex-1 bg-rule" />
					</div>
					<div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
						{ANIME_MOOD_LIST.map((mood, i) => (
							<MoodButton
								key={mood.value}
								mood={mood}
								index={GENERAL_MOODS.length + i}
								isSelected={selectedMood === mood.value}
								loading={loading}
								onSelect={handleMoodSelect}
								variant="anime"
							/>
						))}
					</div>
				</div>

				{/* ── Surprise Me — demoted secondary escape hatch ── */}
				<div className="mb-8 flex flex-col items-center gap-3">
					<button
						type="button"
						onClick={handleRoulette}
						disabled={rouletteLoading}
						className="inline-flex items-center gap-2.5 rounded-sm border border-rule bg-transparent px-5 py-2.5 font-mono text-[11px] tracking-[0.18em] text-ink-dim uppercase transition-all duration-200 hover:border-ink-dim hover:text-ink disabled:opacity-50"
					>
						{rouletteLoading ? (
							<Loader2 className="h-4 w-4 animate-spin" />
						) : (
							<Dices className="h-4 w-4" />
						)}
						In a rush · Surprise me
					</button>
					{isAnimeMood && (
						<label className="flex cursor-pointer items-center gap-2 font-mono text-[10px] tracking-[0.14em] text-ink-faint uppercase">
							<input
								type="checkbox"
								checked={dubOnly}
								onChange={(e) => setDubOnly(e.target.checked)}
								className="h-3.5 w-3.5 rounded-sm border-rule accent-brand"
							/>
							Dubbed only
						</label>
					)}
				</div>

				{/* ── Error ── */}
				{error && <p className="mb-6 text-center text-sm text-accent-red">{error}</p>}

				{/* ── Roulette pick — editorial spotlight ── */}
				{roulettePick && (
					<div
						className="mx-auto mb-14 max-w-3xl"
						style={{ animation: "fadeUp 0.5s ease-out both" }}
					>
						<div className="mb-5 flex items-center gap-2.5 text-center font-mono text-[11px] tracking-[0.2em] text-brand-ink uppercase">
							<span className="text-brand">●</span>
							Tonight&apos;s pick
						</div>
						<Link
							href={`/title/${roulettePick.id}`}
							className="group relative block overflow-hidden rounded-sm border border-rule"
						>
							{/* Blurred poster backdrop */}
							<div className="absolute inset-0">
								{roulettePick.posterPath && (
									<Image
										src={tmdbPosterUrl(roulettePick.posterPath, "lg")!}
										alt=""
										fill
										className="object-cover blur-[3px] brightness-[0.3] saturate-[1.3]"
									/>
								)}
								<div className="absolute inset-0 bg-gradient-to-r from-[var(--cinema-overlay-heavy)] via-[var(--cinema-overlay-medium)] to-[var(--cinema-overlay-heavy)]" />
							</div>

							<div className="relative flex items-center gap-6 px-6 py-8 md:gap-10 md:px-10 md:py-10">
								{roulettePick.posterPath && (
									<div className="hidden flex-shrink-0 md:block">
										<Image
											src={tmdbPosterUrl(roulettePick.posterPath, "md")!}
											alt={roulettePick.title}
											width={140}
											height={210}
											className="rounded-sm shadow-[0_16px_48px_rgba(0,0,0,0.5)] transition-transform duration-500 group-hover:-translate-y-1 group-hover:scale-[1.02]"
										/>
									</div>
								)}
								<div className="flex-1">
									<div className="mb-2 flex items-center gap-2 font-mono text-[10px] tracking-[0.16em] text-ink-dim uppercase">
										{roulettePick.type === "tv" ? (
											<Tv className="h-3 w-3" />
										) : (
											<Film className="h-3 w-3" />
										)}
										<span>
											{roulettePick.year} · {roulettePick.type === "tv" ? "TV Show" : "Movie"}
										</span>
									</div>
									<h3 className="font-serif text-3xl font-medium tracking-[-0.015em] text-ink transition-colors group-hover:text-brand-ink md:text-4xl">
										{roulettePick.title}
									</h3>
									<p className="mt-3 max-w-[500px] text-[15px] leading-[1.7] text-ink-2">
										{roulettePick.pitch}
									</p>
									<div className="mt-5 flex flex-wrap items-center gap-3">
										<span className="inline-flex items-center gap-2 rounded-sm border border-brand bg-brand px-5 py-2 font-mono text-[11px] tracking-[0.2em] text-background uppercase">
											Open the dossier →
										</span>
										{roulettePick.score && <ScoreRing score={roulettePick.score} size="sm" />}
									</div>
									{roulettePick.vibe_tags.length > 0 && (
										<div className="mt-4 flex flex-wrap gap-1.5">
											{roulettePick.vibe_tags.map((tag) => (
												<span
													key={tag}
													className="rounded-sm border border-rule px-3 py-0.5 font-mono text-[10px] tracking-[0.14em] text-ink-dim uppercase"
												>
													{tag}
												</span>
											))}
										</div>
									)}
								</div>
							</div>
						</Link>
					</div>
				)}

				{/* ── Loading ── */}
				{loading && (
					<div className="py-20 text-center" style={{ animation: "fadeIn 0.3s ease-out both" }}>
						<div className="mx-auto mb-5 h-10 w-10">
							<Loader2 className="h-10 w-10 animate-spin text-brand/60" />
						</div>
						<p className="font-mono text-[11px] tracking-[0.2em] text-ink-dim uppercase">
							Curating{" "}
							{selectedMoodData ? (
								<span className="text-brand-ink">{selectedMoodData.label}</span>
							) : (
								"recommendations"
							)}
							…
						</p>
					</div>
				)}

				{/* ── Recommendations ── */}
				{!loading && recommendations.length > 0 && (
					<div style={{ animation: "fadeUp 0.5s ease-out both" }}>
						<div className="mb-6 flex items-end justify-between border-b border-rule pb-4">
							<div>
								<div className="mb-2 font-mono text-[10px] tracking-[0.2em] text-ink-faint uppercase">
									For tonight&apos;s mood
								</div>
								<h2 className="font-serif text-3xl font-medium leading-none tracking-[-0.015em] text-ink md:text-4xl">
									{selectedMoodData?.label ?? "Recommended"}
									<em className="italic text-brand-ink"> — {recommendations.length} picks.</em>
								</h2>
							</div>
						</div>

						{recommendations.length > 0 && <FeaturedRec rec={recommendations[0]} />}

						{recommendations.length > 1 && (
							<div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
								{recommendations.slice(1).map((rec, i) => (
									<RecCard key={rec.id} rec={rec} index={i} />
								))}
							</div>
						)}
					</div>
				)}
			</div>
		</div>
	);
}

function MoodButton({
	mood,
	index,
	isSelected,
	loading,
	onSelect,
}: {
	mood: { emoji: string; label: string; value: string };
	index: number;
	isSelected: boolean;
	loading: boolean;
	onSelect: (value: string) => void;
	variant?: "anime";
}) {
	const hue = MOOD_HUE[mood.value] ?? 30;
	return (
		<button
			type="button"
			onClick={() => onSelect(mood.value)}
			disabled={loading}
			className={cn(
				"group relative flex min-h-[130px] flex-col items-start justify-between overflow-hidden rounded-sm border px-4 py-5 text-left transition-all duration-300 md:min-h-[150px]",
				isSelected ? "border-brand bg-brand/10" : "border-rule bg-panel hover:border-ink-dim",
				loading && !isSelected && "opacity-40",
			)}
			style={{
				backgroundImage: isSelected
					? `linear-gradient(135deg, hsl(${hue} 40% 45% / 0.22), hsl(${hue} 30% 30% / 0.06))`
					: `linear-gradient(135deg, hsl(${hue} 30% 35% / 0.07), transparent 60%)`,
			}}
		>
			<span className="font-mono text-[10px] tracking-[0.18em] text-ink-faint uppercase">
				{String(index + 1).padStart(2, "0")}
			</span>
			<div className="mt-auto">
				<div className="font-serif text-xl font-medium leading-[1.1] tracking-[-0.015em] text-ink md:text-2xl">
					{mood.label}
				</div>
				{isSelected && loading && (
					<div className="mt-2 font-mono text-[10px] tracking-[0.2em] text-brand-ink uppercase">
						Curating…
					</div>
				)}
			</div>
		</button>
	);
}

/** Large featured recommendation — poster + info side by side */
function FeaturedRec({ rec }: { rec: RecommendationCard }) {
	const posterUrl = tmdbPosterUrl(rec.posterPath, "lg");
	const hasLink = isValidSlug(rec.id);

	const content = (
		<div className="flex flex-col gap-5 p-5 sm:flex-row sm:gap-8 sm:p-6">
			{/* Large poster */}
			<div className="relative mx-auto w-[180px] flex-shrink-0 overflow-hidden rounded-sm sm:mx-0 sm:w-[200px]">
				{posterUrl ? (
					<Image
						src={posterUrl}
						alt={rec.title}
						width={200}
						height={300}
						className="aspect-[2/3] w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
					/>
				) : (
					<div className="aspect-[2/3]">
						<PosterFallback title={rec.title} />
					</div>
				)}
			</div>

			{/* Info */}
			<div className="flex-1 py-2">
				<div className="flex items-start justify-between gap-3">
					<div>
						<h3 className="font-serif text-2xl font-medium tracking-[-0.015em] text-ink transition-colors group-hover:text-brand-ink md:text-3xl">
							{rec.title}
						</h3>
						<p className="mt-1 flex items-center gap-2 font-mono text-[10px] tracking-[0.16em] text-ink-dim uppercase">
							{rec.mediaType === "tv" ? <Tv className="h-3 w-3" /> : <Film className="h-3 w-3" />}
							{rec.year} · {rec.mediaType === "tv" ? "TV" : "Movie"}
						</p>
					</div>
					{rec.score !== null && rec.score > 0 && <ScoreRing score={rec.score} size="sm" />}
				</div>

				{rec.genres.length > 0 && (
					<div className="mt-3 flex flex-wrap gap-1.5">
						{rec.genres.slice(0, 4).map((g) => (
							<span
								key={g}
								className="rounded-sm border border-rule px-2.5 py-0.5 font-mono text-[10px] tracking-[0.14em] text-ink-dim uppercase"
							>
								{g}
							</span>
						))}
					</div>
				)}

				<p className="mt-4 text-[14px] leading-[1.7] text-ink-2">{rec.reason}</p>

				{rec.vibe_tags.length > 0 && (
					<div className="mt-4 flex flex-wrap gap-1.5">
						{rec.vibe_tags.map((tag) => (
							<span
								key={tag}
								className="rounded-sm px-2.5 py-0.5 font-mono text-[10px] tracking-[0.14em] text-ink-faint uppercase"
							>
								· {tag}
							</span>
						))}
					</div>
				)}
			</div>
		</div>
	);

	const cardClass =
		"group overflow-hidden rounded-sm border border-rule bg-panel transition-all duration-300 hover:border-ink-dim";

	if (hasLink) {
		return (
			<Link
				href={`/title/${rec.id}`}
				className={cardClass}
				style={{ animation: "fadeUp 0.5s ease-out 0.05s both" }}
			>
				{content}
			</Link>
		);
	}
	return (
		<div className={cardClass} style={{ animation: "fadeUp 0.5s ease-out 0.05s both" }}>
			{content}
		</div>
	);
}

/** Standard recommendation card — poster + compact info */
function RecCard({ rec, index }: { rec: RecommendationCard; index: number }) {
	const posterUrl = tmdbPosterUrl(rec.posterPath, "md");
	const hasLink = isValidSlug(rec.id);

	const content = (
		<div className="flex gap-4">
			<div className="relative w-[90px] flex-shrink-0 overflow-hidden rounded-sm">
				{posterUrl ? (
					<Image
						src={posterUrl}
						alt={rec.title}
						width={90}
						height={135}
						className="aspect-[2/3] w-full object-cover"
					/>
				) : (
					<div className="aspect-[2/3]">
						<PosterFallback title={rec.title} />
					</div>
				)}
			</div>
			<div className="flex-1 py-1">
				<div className="flex items-start justify-between gap-2">
					<div>
						<h3 className="font-serif text-lg font-medium leading-tight tracking-[-0.01em] text-ink transition-colors group-hover:text-brand-ink">
							{rec.title}
						</h3>
						<p className="mt-1 flex items-center gap-1.5 font-mono text-[10px] tracking-[0.14em] text-ink-dim uppercase">
							{rec.mediaType === "tv" ? <Tv className="h-3 w-3" /> : <Film className="h-3 w-3" />}
							{rec.year}
						</p>
					</div>
					{rec.score !== null && rec.score > 0 && <ScoreRing score={rec.score} size="sm" />}
				</div>
				<p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-ink-2">{rec.reason}</p>
				{rec.vibe_tags.length > 0 && (
					<div className="mt-2.5 flex flex-wrap gap-1">
						{rec.vibe_tags.slice(0, 3).map((tag) => (
							<span
								key={tag}
								className="rounded-sm border border-rule px-2 py-0.5 font-mono text-[9px] tracking-[0.14em] text-ink-faint uppercase"
							>
								{tag}
							</span>
						))}
					</div>
				)}
			</div>
		</div>
	);

	const cardClass =
		"group overflow-hidden rounded-sm border border-rule bg-panel p-4 transition-all duration-300 hover:border-ink-dim";

	if (hasLink) {
		return (
			<Link
				href={`/title/${rec.id}`}
				className={cardClass}
				style={{ animation: `fadeUp 0.4s ease-out ${0.1 + index * 0.05}s both` }}
			>
				{content}
			</Link>
		);
	}
	return (
		<div
			className={cardClass}
			style={{ animation: `fadeUp 0.4s ease-out ${0.1 + index * 0.05}s both` }}
		>
			{content}
		</div>
	);
}
