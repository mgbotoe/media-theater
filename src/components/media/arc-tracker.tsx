"use client";

import { useEffect, useState } from "react";
import { ArcDetailPanel } from "@/components/media/arc-detail-panel";
import { ArcEditModal } from "@/components/media/arc-edit-modal";
import { ArcProgressBar } from "@/components/media/arc-progress-bar";
import { buildSeasonMap, getArcProgress, seasonEpisodeToAbsolute } from "@/lib/arc-utils";
import { useAuth } from "@/lib/hooks/use-auth";
import { useTvProgress } from "@/lib/hooks/use-tv-progress";

interface Arc {
	id: string;
	tmdbId: number;
	name: string;
	startEpisode: number;
	endEpisode: number;
	description: string;
	isFiller: number;
	sortOrder: number;
	source: string;
	updatedAt: number;
}

interface ArcTrackerProps {
	/** TMDB show ID */
	tmdbId: number;
	/** Display title for Claude prompt */
	title: string;
	/** Total episode count */
	totalEpisodes: number;
	/**
	 * Season breakdown string e.g. "S1: 25 eps, S2: 12 eps"
	 * Used as context for the AI generation prompt.
	 */
	seasonBreakdown: string;
	/**
	 * Season map for converting season+episode to absolute numbers.
	 * Passed from the title page which already has this data.
	 */
	tvSeasons: { seasonNumber: number; episodes: { episode_number: number }[] }[];
	/** CineVault show ID for TV progress lookup (e.g. "tv-1234") */
	showId: string;
}

/**
 * Arc Tracker — Claude-generated story arc breakdown for long-running anime.
 * Fetches cached arcs from the DB on mount and renders a segmented progress bar.
 */
export function ArcTracker({
	tmdbId,
	title,
	totalEpisodes,
	seasonBreakdown,
	tvSeasons,
	showId,
}: ArcTrackerProps) {
	const { token, isAuthenticated } = useAuth();
	const { watchedEpisodes } = useTvProgress(showId);

	const [arcs, setArcs] = useState<Arc[] | null>(null);
	const [loading, setLoading] = useState(true);
	const [generating, setGenerating] = useState(false);
	const [showFiller, setShowFiller] = useState(true);
	const [selectedArcId, setSelectedArcId] = useState<string | null>(null);
	const [editingArc, setEditingArc] = useState<Arc | null>(null);
	const [error, setError] = useState<string | null>(null);

	// Build absolute episode set from watched episodes
	const seasonMap = buildSeasonMap(tvSeasons);
	const watchedAbsolute = new Set<number>();
	for (const ep of watchedEpisodes) {
		const abs = seasonEpisodeToAbsolute(ep.seasonNumber, ep.episodeNumber, seasonMap);
		if (abs !== null) watchedAbsolute.add(abs);
	}

	// Fetch cached arcs on mount
	useEffect(() => {
		async function fetchArcs() {
			try {
				const res = await fetch(`/api/ai/arcs?tmdbId=${tmdbId}`);
				if (res.ok) {
					const data = await res.json();
					setArcs((data as { arcs: Arc[] | null }).arcs);
				}
			} catch {
				// non-fatal — show generate button
			} finally {
				setLoading(false);
			}
		}
		void fetchArcs();
	}, [tmdbId]);

	async function handleGenerate() {
		if (!token) return;
		setGenerating(true);
		setError(null);

		try {
			const res = await fetch("/api/ai/arcs", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${token}`,
				},
				body: JSON.stringify({ tmdbId, title, totalEpisodes, seasonBreakdown }),
			});

			if (!res.ok) {
				const data = await res.json().catch(() => ({}));
				setError((data as { error?: string }).error ?? "Failed to generate arcs");
				return;
			}

			const data = await res.json();
			setArcs((data as { arcs: Arc[] }).arcs);
		} catch {
			setError("Network error — please try again");
		} finally {
			setGenerating(false);
		}
	}

	function handleArcSaved(updated: Arc) {
		setArcs((prev) => prev?.map((a) => (a.id === updated.id ? updated : a)) ?? null);
	}

	const visibleArcs = arcs ? (showFiller ? arcs : arcs.filter((a) => a.isFiller === 0)) : [];
	const selectedArc = visibleArcs.find((a) => a.id === selectedArcId) ?? null;

	// Estimated time remaining
	const unwatchedEps = totalEpisodes - watchedAbsolute.size;
	const minutesLeft = unwatchedEps * 23;
	const hoursLeft = Math.floor(minutesLeft / 60);
	const minsLeft = minutesLeft % 60;
	const timeLabel =
		hoursLeft > 0 ? `${hoursLeft}h ${minsLeft}m remaining` : `${minsLeft}m remaining`;

	if (loading) {
		return (
			<section>
				<div className="mb-3 flex items-center justify-between">
					<h2 className="font-heading text-xl font-bold text-text-primary">Arc Tracker</h2>
				</div>
				<div className="h-3 w-full animate-pulse rounded-full bg-surface-raised" />
			</section>
		);
	}

	return (
		<section>
			<div className="mb-3 flex flex-wrap items-center justify-between gap-2">
				<h2 className="font-heading text-xl font-bold text-text-primary">Arc Tracker</h2>

				<div className="flex items-center gap-3">
					{arcs && arcs.some((a) => a.isFiller === 1) && (
						<button
							type="button"
							onClick={() => setShowFiller((v) => !v)}
							className="text-xs text-text-secondary transition-colors hover:text-text-primary"
						>
							{showFiller ? "Hide filler" : "Show filler"}
						</button>
					)}
					{arcs && unwatchedEps > 0 && (
						<span className="text-xs text-text-secondary">{timeLabel}</span>
					)}
				</div>
			</div>

			{!arcs ? (
				<div className="flex flex-col items-center gap-3 rounded-xl border border-border bg-surface px-6 py-8 text-center">
					<p className="text-sm text-text-secondary">
						No arc breakdown yet. Generate one with Claude to track your progress through each story
						arc.
					</p>
					{isAuthenticated ? (
						<button
							type="button"
							onClick={handleGenerate}
							disabled={generating}
							className="rounded-lg bg-purple-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-purple-700 disabled:opacity-50"
						>
							{generating ? "Generating..." : "Generate Arc Breakdown"}
						</button>
					) : (
						<p className="text-xs text-text-secondary">Sign in to generate an arc breakdown.</p>
					)}
					{error && <p className="text-xs text-red-400">{error}</p>}
				</div>
			) : (
				<>
					<ArcProgressBar
						arcs={visibleArcs}
						totalEpisodes={totalEpisodes}
						watchedAbsolute={watchedAbsolute}
						selectedArcId={selectedArcId}
						onSelectArc={(id) => setSelectedArcId((prev) => (prev === id ? null : id))}
					/>

					{selectedArc && (
						<ArcDetailPanel
							arc={selectedArc}
							watchedCount={
								getArcProgress(selectedArc.startEpisode, selectedArc.endEpisode, watchedAbsolute)
									.watched
							}
							isAuthenticated={isAuthenticated}
							onEditRequest={() => setEditingArc(selectedArc)}
						/>
					)}

					{error && <p className="mt-2 text-xs text-red-400">{error}</p>}
				</>
			)}

			{editingArc && (
				<ArcEditModal
					arc={editingArc}
					onClose={() => setEditingArc(null)}
					onSaved={handleArcSaved}
				/>
			)}
		</section>
	);
}
