"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { tmdbPosterUrl } from "@/lib/constants";
import { RdProvider } from "@/lib/hooks/rd-context";
import { useDiary } from "@/lib/hooks/use-diary";
import { useRdAvailability } from "@/lib/hooks/use-rd-availability";
import type { MediaCard } from "@/types/media";

interface AiSection {
	name: string;
	emoji: string;
	description: string;
	titles: string[];
}

interface ResolvedSection {
	name: string;
	emoji: string;
	description: string;
	cards: WatchlistCard[];
}

type WatchlistCard = MediaCard & {
	directors?: { id: number; name: string }[];
};

interface WatchlistContentProps {
	cards: WatchlistCard[];
	titlesForAi: { title: string; year: number | null; type: "movie" | "tv" }[];
}

export function WatchlistContent({ cards, titlesForAi }: WatchlistContentProps) {
	const uniqueCards = useMemo(() => {
		const seen = new Set<string>();
		return cards.filter((c) => {
			if (seen.has(c.id)) return false;
			seen.add(c.id);
			return true;
		});
	}, [cards]);
	const { available } = useRdAvailability(uniqueCards, true);

	const [sections, setSections] = useState<AiSection[]>([]);
	const [loading, setLoading] = useState(false);
	const [organized, setOrganized] = useState(false);
	const mountedRef = useRef(false);
	const { entries } = useDiary();

	useEffect(() => {
		if (mountedRef.current || titlesForAi.length === 0) return;
		mountedRef.current = true;
		fetchSections(false);
	}, [titlesForAi]);

	async function fetchSections(force: boolean) {
		setLoading(true);
		try {
			const watchedTitles = entries.map((e) => e.title).slice(0, 30);
			const res = await fetch("/api/ai/organize-watchlist", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ titles: titlesForAi, watchedTitles, force }),
			});
			if (res.ok) {
				const data = await res.json();
				if (data.sections?.length > 0) {
					setSections(data.sections);
					setOrganized(true);
				}
			}
		} catch {
			// fallback
		} finally {
			setLoading(false);
		}
	}

	function resolveSections(aiSections: AiSection[]): ResolvedSection[] {
		const claimed = new Set<string>();
		const result: ResolvedSection[] = [];

		for (const section of aiSections) {
			const aiTitles = section.titles.map((t) => t.toLowerCase().trim());
			const matched: WatchlistCard[] = [];

			for (const card of cards) {
				if (claimed.has(card.id)) continue;
				const cardTitle = card.title.toLowerCase().trim();

				const isMatch = aiTitles.some(
					(ai) =>
						ai === cardTitle ||
						cardTitle.startsWith(ai) ||
						ai.startsWith(cardTitle) ||
						cardTitle.split(":")[0].trim() === ai.split(":")[0].trim(),
				);

				if (isMatch) {
					matched.push(card);
					claimed.add(card.id);
				}
			}

			if (matched.length >= 3) {
				result.push({
					name: section.name,
					emoji: section.emoji,
					description: section.description,
					cards: matched,
				});
			}
		}

		return result;
	}

	if (loading) {
		return (
			<div className="mt-16 border-t border-dashed border-rule pt-20 text-center">
				<p className="font-serif text-3xl italic text-ink-dim">Organizing your shelf…</p>
				<p className="mt-3 font-mono text-[11px] tracking-[0.2em] text-ink-faint uppercase">
					Curating sections from {cards.length} titles
				</p>
			</div>
		);
	}

	const resolved = organized && sections.length > 0 ? resolveSections(sections) : [];
	const showOrganized = resolved.length > 0;

	return (
		<RdProvider available={available}>
			{/* Reorganize control — ghost CTA right-aligned */}
			{showOrganized && (
				<div className="mt-8 flex items-center justify-between">
					<div className="font-mono text-[10px] tracking-[0.2em] text-ink-faint uppercase">
						AI-curated · {resolved.length} {resolved.length === 1 ? "section" : "sections"}
					</div>
					<button
						type="button"
						onClick={() => {
							setSections([]);
							setOrganized(false);
							fetchSections(true);
						}}
						className="border border-rule bg-transparent px-3.5 py-2 font-mono text-[10px] tracking-[0.2em] text-ink-dim uppercase transition-colors hover:border-brand hover:text-brand-ink"
					>
						Reorganize
					</button>
				</div>
			)}

			{/* AI-organized sections */}
			{showOrganized ? (
				<div className="mt-10 space-y-16">
					{resolved.map((section, si) => (
						<section
							key={section.name}
							style={{ animation: `fadeUp 0.5s ease-out ${si * 0.08}s backwards` }}
						>
							{/* Section head — big faint serif number + h2 + count */}
							<div className="mb-6 grid grid-cols-[auto_1fr_auto] items-baseline gap-6 border-b border-rule pb-5">
								<span className="font-serif text-5xl font-medium text-ink-faint tabular-nums md:text-6xl">
									{String(si + 1).padStart(2, "0")}
								</span>
								<div>
									<h2
										className="font-serif text-3xl font-medium text-ink md:text-4xl"
										style={{ letterSpacing: "-0.01em" }}
									>
										<span className="mr-2.5 text-brand-ink">{section.emoji}</span>
										{section.name}
									</h2>
									<p className="mt-1.5 font-serif text-sm italic text-ink-dim md:text-base">
										{section.description}
									</p>
								</div>
								<span className="font-mono text-[10px] tracking-[0.2em] text-ink-faint uppercase">
									{section.cards.length} film{section.cards.length === 1 ? "" : "s"}
								</span>
							</div>

							{/* Rows */}
							<div className="flex flex-col gap-2">
								{section.cards.map((card, ci) => (
									<WatchlistRow key={card.id} card={card} index={ci} />
								))}
							</div>
						</section>
					))}
				</div>
			) : (
				// Fallback — unorganized, still editorial row list
				<div className="mt-10" style={{ animation: "fadeUp 0.4s ease-out both" }}>
					<div className="mb-6 grid grid-cols-[auto_1fr_auto] items-baseline gap-6 border-b border-rule pb-5">
						<span className="font-serif text-5xl font-medium text-ink-faint tabular-nums md:text-6xl">
							01
						</span>
						<div>
							<h2
								className="font-serif text-3xl font-medium text-ink md:text-4xl"
								style={{ letterSpacing: "-0.01em" }}
							>
								All <em className="text-brand-ink">titles.</em>
							</h2>
							<p className="mt-1.5 font-serif text-sm italic text-ink-dim md:text-base">
								Your full queue, unsorted.
							</p>
						</div>
						<span className="font-mono text-[10px] tracking-[0.2em] text-ink-faint uppercase">
							{cards.length} films
						</span>
					</div>
					<div className="flex flex-col gap-2">
						{cards.map((card, ci) => (
							<WatchlistRow key={card.id} card={card} index={ci} />
						))}
					</div>
				</div>
			)}
		</RdProvider>
	);
}

/**
 * Editorial row — canonical pattern from the CineVault prototype:
 * 72×108 poster · title + mono meta + italic synopsis · CV score · ghost CTA.
 * Hover: bg shifts, left border brand, +10px left-pad. No shadows/glows.
 */
function WatchlistRow({ card, index }: { card: WatchlistCard; index: number }) {
	const poster = card.posterPath ? tmdbPosterUrl(card.posterPath, "sm") : null;
	const metaBits = [
		card.year,
		card.mediaType === "tv" ? "TV" : "Film",
		...card.genres.slice(0, 2),
	].filter(Boolean);

	// Stacked-links pattern: an absolute-positioned Link overlay handles row click,
	// while the director <Link>s sit above it (relative + z-10) so nested anchors never occur.
	return (
		<div
			className="group relative grid grid-cols-[72px_1fr_auto] items-center gap-5 border-l-2 border-rule bg-panel px-5 py-4 transition-all hover:border-brand hover:bg-panel-2 hover:pl-[calc(1.25rem+10px)] focus-within:border-brand md:grid-cols-[72px_1fr_auto_auto] md:gap-6"
			style={{ animation: `fadeUp 0.4s ease-out ${index * 0.03}s backwards` }}
		>
			{/* Invisible overlay link — handles row-wide clicks */}
			<Link
				href={`/title/${card.id}`}
				className="absolute inset-0 z-0"
				aria-label={`Open ${card.title}`}
				tabIndex={-1}
			/>
			<div className="pointer-events-none relative z-[1] h-[108px] w-[72px] flex-shrink-0 overflow-hidden border border-rule bg-panel-2">
				{poster ? (
					<Image
						src={poster}
						alt={card.title}
						fill
						sizes="72px"
						className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
					/>
				) : (
					<div className="flex h-full w-full items-center justify-center font-serif text-lg text-ink-faint">
						{card.title.slice(0, 2)}
					</div>
				)}
			</div>

			<div className="pointer-events-none relative z-[1] min-w-0">
				<div className="truncate font-serif text-xl font-medium leading-tight text-ink group-hover:text-brand-ink md:text-2xl">
					{card.title}
				</div>
				<div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[10px] tracking-[0.15em] text-ink-faint uppercase">
					{metaBits.map((bit, i) => (
						<span key={`${bit}-${i}`} className="flex items-center gap-2">
							{i > 0 && <span className="text-ink-whisper">·</span>}
							<span>{bit}</span>
						</span>
					))}
				</div>
				{card.directors && card.directors.length > 0 && (
					<div className="pointer-events-auto mt-1 font-mono text-[10px] tracking-[0.18em] text-ink-faint uppercase">
						<span>{card.mediaType === "tv" ? "Created by " : "Directed by "}</span>
						{card.directors.slice(0, 2).map((d, i) => (
							<span key={d.id}>
								{i > 0 && <span className="text-ink-whisper">{" · "}</span>}
								<Link
									href={`/person/${d.id}`}
									className="relative z-[2] text-ink-dim transition-colors hover:text-brand-ink"
								>
									{d.name}
								</Link>
							</span>
						))}
					</div>
				)}
				{card.overview && (
					<p className="mt-2 line-clamp-2 font-serif text-sm italic leading-snug text-ink-dim md:text-[15px]">
						{card.overview}
					</p>
				)}
			</div>

			{card.score !== null && (
				<div className="pointer-events-none relative z-[1] hidden flex-col items-end md:flex">
					<div className="font-mono text-[9px] tracking-[0.2em] text-ink-faint uppercase">CV</div>
					<div className="mt-0.5 font-serif text-3xl font-medium text-brand-ink tabular-nums">
						{card.score}
					</div>
				</div>
			)}

			<span className="pointer-events-none relative z-[1] font-mono text-[10px] tracking-[0.2em] text-ink-faint uppercase transition-colors group-hover:text-brand-ink">
				Open →
			</span>
		</div>
	);
}
