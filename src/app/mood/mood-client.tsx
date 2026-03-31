"use client";

import { Dices, Film, Loader2, Play, Sparkles, Tv } from "lucide-react";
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

/** Ambient color palette per mood for the atmospheric background shift */
const MOOD_AMBIENCE: Record<string, { from: string; to: string }> = {
	"adrenaline-rush": { from: "rgba(255,77,90,0.08)", to: "rgba(224,146,46,0.05)" },
	"need-a-laugh": { from: "rgba(224,146,46,0.08)", to: "rgba(255,77,90,0.04)" },
	"feel-good-cry": { from: "rgba(168,85,247,0.06)", to: "rgba(52,209,191,0.04)" },
	"mind-bending": { from: "rgba(168,85,247,0.1)", to: "rgba(52,209,191,0.06)" },
	"scare-me": { from: "rgba(255,77,90,0.1)", to: "rgba(0,0,0,0.1)" },
	romantic: { from: "rgba(255,77,90,0.06)", to: "rgba(168,85,247,0.06)" },
	"epic-adventure": { from: "rgba(52,209,191,0.08)", to: "rgba(224,146,46,0.05)" },
	"mystery-thriller": { from: "rgba(168,85,247,0.08)", to: "rgba(255,77,90,0.05)" },
	"deep-drama": { from: "rgba(168,85,247,0.06)", to: "rgba(224,146,46,0.04)" },
	"feel-good-vibes": { from: "rgba(52,209,191,0.08)", to: "rgba(224,146,46,0.06)" },
	"late-night-chill": { from: "rgba(52,209,191,0.06)", to: "rgba(168,85,247,0.06)" },
	"family-friendly": { from: "rgba(224,146,46,0.06)", to: "rgba(52,209,191,0.05)" },
	// Anime moods
	"shonen-power-hour": { from: "rgba(255,77,90,0.1)", to: "rgba(224,146,46,0.08)" },
	"cozy-slice-of-life": { from: "rgba(52,209,191,0.08)", to: "rgba(168,85,247,0.04)" },
	"mind-bending-anime": { from: "rgba(168,85,247,0.12)", to: "rgba(52,209,191,0.08)" },
	"emotional-devastation": { from: "rgba(168,85,247,0.08)", to: "rgba(255,77,90,0.06)" },
	"isekai-adventure": { from: "rgba(52,209,191,0.1)", to: "rgba(224,146,46,0.06)" },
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
	const ambience = selectedMood ? MOOD_AMBIENCE[selectedMood] : null;
	const isAnimeMood = selectedMood ? ANIME_MOODS.has(selectedMood) : false;

	return (
		<div className="relative min-h-screen">
			{/* ── Ambient background that shifts with mood ── */}
			<div
				className="pointer-events-none fixed inset-0 -z-10 transition-all duration-[1.5s] ease-out"
				style={{
					background: ambience
						? `radial-gradient(ellipse at top left, ${ambience.from}, transparent 50%), radial-gradient(ellipse at bottom right, ${ambience.to}, transparent 50%)`
						: "transparent",
				}}
			/>

			<div className="mx-auto max-w-[1400px] px-4 py-8 md:px-12">
				{/* ── Header with animated gradient accent ── */}
				<div className="relative mb-12 overflow-hidden rounded-3xl border border-white/[0.04] bg-white/[0.02] px-6 py-8 text-center md:px-12 md:py-14">
					{/* Subtle animated gradient behind header */}
					<div
						className="pointer-events-none absolute inset-0 opacity-30"
						style={{
							background:
								"radial-gradient(ellipse at 30% 50%, var(--accent-purple-glow), transparent 60%), radial-gradient(ellipse at 70% 50%, var(--accent-teal-glow), transparent 60%)",
						}}
					/>

					<div className="relative">
						<div
							className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-accent-purple/15"
							style={{ boxShadow: "0 0 40px var(--accent-purple-glow)" }}
						>
							<Sparkles className="h-8 w-8 text-accent-purple" />
						</div>
						<h1 className="font-heading text-3xl font-bold text-text-primary md:text-5xl">
							What&apos;s your mood?
						</h1>
						<p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-text-secondary">
							Pick a vibe and let AI curate the perfect watchlist for your evening
						</p>
					</div>
				</div>

				{/* ── Mood grid — glass cards with atmosphere ── */}
				<div className="mx-auto mb-4 grid max-w-3xl grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
					{GENERAL_MOODS.map((mood) => (
						<MoodButton
							key={mood.value}
							mood={mood}
							isSelected={selectedMood === mood.value}
							loading={loading}
							onSelect={handleMoodSelect}
						/>
					))}
				</div>

				{/* ── Anime moods — visually distinct section ── */}
				<div className="mx-auto mb-10 max-w-3xl">
					<div className="mb-3 flex items-center gap-2 px-1">
						<div className="h-px flex-1 bg-accent-purple/20" />
						<span className="text-[11px] font-semibold uppercase tracking-widest text-accent-purple">
							Anime Vibes
						</span>
						<div className="h-px flex-1 bg-accent-purple/20" />
					</div>
					<div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
						{ANIME_MOOD_LIST.map((mood) => (
							<MoodButton
								key={mood.value}
								mood={mood}
								isSelected={selectedMood === mood.value}
								loading={loading}
								onSelect={handleMoodSelect}
								variant="anime"
							/>
						))}
					</div>
				</div>

				{/* ── Roulette ── */}
				<div className="mb-8 flex flex-col items-center gap-3">
					<button
						type="button"
						onClick={handleRoulette}
						disabled={rouletteLoading}
						className="inline-flex items-center gap-2.5 rounded-[14px] border border-accent-gold/30 bg-accent-gold/8 px-7 py-3 text-sm font-semibold text-accent-gold transition-all duration-300 hover:border-accent-gold/50 hover:bg-accent-gold/15 hover:shadow-[0_0_24px_rgba(224,146,46,0.15)] active:scale-[0.97] disabled:opacity-50"
					>
						{rouletteLoading ? (
							<Loader2 className="h-5 w-5 animate-spin" />
						) : (
							<Dices className="h-5 w-5" />
						)}
						Surprise Me — Just Pick Something
					</button>
					{isAnimeMood && (
						<label className="flex cursor-pointer items-center gap-2 text-xs text-text-muted">
							<input
								type="checkbox"
								checked={dubOnly}
								onChange={(e) => setDubOnly(e.target.checked)}
								className="h-3.5 w-3.5 rounded border-border accent-accent-purple"
							/>
							Dubbed only
						</label>
					)}
				</div>

				{/* ── Error ── */}
				{error && <p className="mb-6 text-center text-sm text-accent-red">{error}</p>}

				{/* ── Roulette pick — cinematic spotlight ── */}
				{roulettePick && (
					<div
						className="mx-auto mb-14 max-w-3xl"
						style={{ animation: "fadeUp 0.5s ease-out both" }}
					>
						<h2 className="mb-5 text-center font-heading text-lg font-semibold text-accent-gold">
							🎰 Tonight&apos;s Pick
						</h2>
						<Link
							href={`/title/${roulettePick.id}`}
							className="group relative block overflow-hidden rounded-2xl border border-accent-gold/20"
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
											className="rounded-xl shadow-[0_16px_48px_rgba(0,0,0,0.5)] transition-transform duration-500 group-hover:-translate-y-1 group-hover:scale-[1.02]"
										/>
									</div>
								)}
								<div className="flex-1">
									<div className="mb-2 flex items-center gap-2">
										<span className="flex h-5 w-5 items-center justify-center rounded-full bg-black/40 backdrop-blur-sm">
											{roulettePick.type === "tv" ? (
												<Tv className="h-2.5 w-2.5 text-accent-teal" />
											) : (
												<Film className="h-2.5 w-2.5 text-accent-gold" />
											)}
										</span>
										<span className="text-xs text-text-muted">
											{roulettePick.year} · {roulettePick.type === "tv" ? "TV Show" : "Movie"}
										</span>
									</div>
									<h3 className="font-heading text-2xl font-bold text-white transition-colors group-hover:text-accent-gold md:text-3xl">
										{roulettePick.title}
									</h3>
									<p className="mt-3 max-w-[500px] text-sm leading-[1.7] text-text-secondary">
										{roulettePick.pitch}
									</p>
									<div className="mt-4 flex flex-wrap items-center gap-3">
										<span className="inline-flex items-center gap-2 rounded-[10px] bg-accent-red px-5 py-2 text-[13px] font-semibold text-white shadow-[0_4px_16px_var(--accent-red-glow)]">
											<Play className="h-3.5 w-3.5 fill-current" />
											View Details
										</span>
										{roulettePick.score && <ScoreRing score={roulettePick.score} size="sm" />}
									</div>
									{roulettePick.vibe_tags.length > 0 && (
										<div className="mt-4 flex flex-wrap gap-1.5">
											{roulettePick.vibe_tags.map((tag) => (
												<span
													key={tag}
													className="rounded-full border border-accent-purple/20 bg-accent-purple/8 px-3 py-0.5 text-[11px] font-medium text-accent-purple"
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
						<div className="relative mx-auto mb-5 h-14 w-14">
							<Loader2 className="h-14 w-14 animate-spin text-accent-purple/40" />
							<div
								className="absolute inset-0 rounded-full blur-[20px]"
								style={{ background: "var(--accent-purple-glow)" }}
							/>
						</div>
						<p className="text-sm text-text-muted">
							AI is curating{" "}
							{selectedMoodData ? (
								<>
									<span className="text-text-secondary">
										{selectedMoodData.emoji} {selectedMoodData.label}
									</span>{" "}
									picks
								</>
							) : (
								"recommendations"
							)}
							...
						</p>
					</div>
				)}

				{/* ── Recommendations — poster-forward cinematic cards ── */}
				{!loading && recommendations.length > 0 && (
					<div style={{ animation: "fadeUp 0.5s ease-out both" }}>
						<h2 className="mb-6 font-heading text-xl font-semibold text-text-primary">
							{selectedMoodData
								? `${selectedMoodData.emoji} Picks for "${selectedMoodData.label}"`
								: "Recommended for you"}
						</h2>

						{/* First rec — large featured card */}
						{recommendations.length > 0 && <FeaturedRec rec={recommendations[0]} />}

						{/* Remaining recs — poster grid with info */}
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
	isSelected,
	loading,
	onSelect,
	variant,
}: {
	mood: { emoji: string; label: string; value: string };
	isSelected: boolean;
	loading: boolean;
	onSelect: (value: string) => void;
	variant?: "anime";
}) {
	const isAnimeVariant = variant === "anime";
	return (
		<button
			key={mood.value}
			type="button"
			onClick={() => onSelect(mood.value)}
			disabled={loading}
			className={cn(
				"group flex flex-col items-center gap-2.5 rounded-2xl border px-3 py-5 transition-all duration-300",
				isSelected
					? isAnimeVariant
						? "border-accent-purple/50 bg-accent-purple/15 shadow-[0_0_24px_var(--accent-purple-glow)] scale-[1.05]"
						: "border-accent-purple/40 bg-accent-purple/10 shadow-[0_0_24px_var(--accent-purple-glow)] scale-[1.05]"
					: isAnimeVariant
						? "border-accent-purple/10 bg-accent-purple/[0.03] hover:border-accent-purple/25 hover:bg-accent-purple/[0.08] hover:scale-[1.05]"
						: "border-white/[0.06] bg-white/[0.03] hover:border-white/[0.12] hover:bg-white/[0.06] hover:scale-[1.05]",
				loading && !isSelected && "opacity-40",
			)}
		>
			<span className="text-3xl transition-transform duration-300 group-hover:scale-110">
				{mood.emoji}
			</span>
			<span className="text-[11px] font-medium leading-tight text-text-primary">{mood.label}</span>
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
			<div className="relative mx-auto w-[180px] flex-shrink-0 overflow-hidden rounded-xl sm:mx-0 sm:w-[200px]">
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
						<h3 className="font-heading text-xl font-bold text-text-primary transition-colors group-hover:text-accent-purple md:text-2xl">
							{rec.title}
						</h3>
						<p className="mt-1 flex items-center gap-2 text-[13px] text-text-muted">
							{rec.mediaType === "tv" ? (
								<Tv className="h-3 w-3 text-accent-teal" />
							) : (
								<Film className="h-3 w-3 text-accent-gold" />
							)}
							{rec.year} · {rec.mediaType === "tv" ? "TV Show" : "Movie"}
						</p>
					</div>
					{rec.score !== null && rec.score > 0 && <ScoreRing score={rec.score} size="sm" />}
				</div>

				{rec.genres.length > 0 && (
					<div className="mt-3 flex flex-wrap gap-1.5">
						{rec.genres.slice(0, 4).map((g) => (
							<span
								key={g}
								className="rounded-full border border-accent-purple/12 bg-accent-purple/8 px-3 py-0.5 text-[11px] font-medium text-accent-purple"
							>
								{g}
							</span>
						))}
					</div>
				)}

				<p className="mt-4 text-sm leading-[1.7] text-text-secondary">{rec.reason}</p>

				{rec.vibe_tags.length > 0 && (
					<div className="mt-4 flex flex-wrap gap-1.5">
						{rec.vibe_tags.map((tag) => (
							<span
								key={tag}
								className="rounded-full border border-white/[0.08] bg-white/[0.04] px-2.5 py-0.5 text-[10px] font-medium text-text-muted"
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
		"group overflow-hidden rounded-2xl border border-white/[0.06] bg-white/[0.03] transition-all duration-300 hover:border-white/[0.12] hover:bg-white/[0.06] hover:shadow-[0_12px_40px_rgba(0,0,0,0.4)]";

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
			<div className="relative w-[90px] flex-shrink-0 overflow-hidden rounded-xl">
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
						<h3 className="font-heading text-[15px] font-semibold text-text-primary transition-colors group-hover:text-accent-purple">
							{rec.title}
						</h3>
						<p className="mt-0.5 flex items-center gap-1.5 text-xs text-text-muted">
							{rec.mediaType === "tv" ? (
								<Tv className="h-3 w-3 text-accent-teal" />
							) : (
								<Film className="h-3 w-3 text-accent-gold" />
							)}
							{rec.year}
						</p>
					</div>
					{rec.score !== null && rec.score > 0 && <ScoreRing score={rec.score} size="sm" />}
				</div>
				<p className="mt-2 line-clamp-2 text-xs leading-relaxed text-text-secondary">
					{rec.reason}
				</p>
				{rec.vibe_tags.length > 0 && (
					<div className="mt-2.5 flex flex-wrap gap-1">
						{rec.vibe_tags.slice(0, 3).map((tag) => (
							<span
								key={tag}
								className="rounded-full border border-accent-purple/15 bg-accent-purple/8 px-2 py-0.5 text-[10px] font-medium text-accent-purple"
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
		"group overflow-hidden rounded-2xl border border-white/[0.06] bg-white/[0.03] p-4 transition-all duration-300 hover:border-white/[0.12] hover:bg-white/[0.06] hover:shadow-[0_8px_32px_rgba(0,0,0,0.3)]";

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
