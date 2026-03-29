"use client";

import { Loader2, RefreshCw, Sparkles } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { HomeCardRow } from "@/components/media/home-card-row";
import { SectionHeader } from "@/components/media/section-header";
import { SpotlightGrid } from "@/components/media/spotlight-grid";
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
	cards: MediaCard[];
}

interface WatchlistContentProps {
	cards: MediaCard[];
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

	// Resolve all sections at once — deduplicate across sections
	function resolveSections(aiSections: AiSection[]): ResolvedSection[] {
		const claimed = new Set<string>();
		const result: ResolvedSection[] = [];

		for (const section of aiSections) {
			const aiTitles = section.titles.map((t) => t.toLowerCase().trim());
			const matched: MediaCard[] = [];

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
			<div
				className="flex flex-col items-center gap-4 py-20 text-center"
				style={{ animation: "fadeIn 0.3s ease-out both" }}
			>
				<div className="relative">
					<Loader2 className="h-12 w-12 animate-spin text-accent-purple/40" />
					<div
						className="absolute inset-0 rounded-full blur-[16px]"
						style={{ background: "var(--accent-purple-glow)" }}
					/>
				</div>
				<div>
					<p className="text-sm font-medium text-text-primary">
						AI is organizing your watchlist...
					</p>
					<p className="mt-1 text-xs text-text-muted">
						Curating smart sections from {cards.length} titles
					</p>
				</div>
			</div>
		);
	}

	if (organized && sections.length > 0) {
		const resolved = resolveSections(sections);

		if (resolved.length === 0) {
			return (
				<RdProvider available={available}>
					<div style={{ animation: "fadeUp 0.4s ease-out both" }}>
						<HomeCardRow title="All Titles" items={cards} />
					</div>
				</RdProvider>
			);
		}

		return (
			<RdProvider available={available}>
				<div className="space-y-10" style={{ animation: "fadeUp 0.5s ease-out both" }}>
					<div className="flex items-center justify-between">
						<div className="flex items-center gap-2 text-[13px] text-accent-purple">
							<Sparkles className="h-3.5 w-3.5" />
							AI-curated sections
						</div>
						<button
							type="button"
							onClick={() => {
								setSections([]);
								setOrganized(false);
								fetchSections(true);
							}}
							className="flex items-center gap-1.5 text-xs text-text-muted transition-colors hover:text-accent-purple"
						>
							<RefreshCw className="h-3 w-3" />
							Reorganize
						</button>
					</div>

					{resolved.map((section, i) => (
						<section key={section.name}>
							<HomeCardRow
								title={`${section.emoji} ${section.name}`}
								items={section.cards}
								icon={i === 0 ? "★" : undefined}
								iconColor={i === 0 ? "gold" : undefined}
							/>
							<p className="-mt-2 text-xs text-text-muted">{section.description}</p>
						</section>
					))}
				</div>
			</RdProvider>
		);
	}

	return (
		<RdProvider available={available}>
			<div style={{ animation: "fadeUp 0.4s ease-out both" }}>
				<HomeCardRow title="All Titles" items={cards} />
			</div>
		</RdProvider>
	);
}
