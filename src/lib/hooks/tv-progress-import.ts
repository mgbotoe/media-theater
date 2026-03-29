import type { TvProgress, WatchedEpisode } from "./use-tv-progress";

const STORAGE_KEY = "cinevault-tv-progress";

interface EpisodeImport {
	showId: string;
	seasonNumber: number;
	episodeNumber: number;
	watchedAt: string;
}

export function importTvProgress(episodes: EpisodeImport[]) {
	if (typeof window === "undefined" || episodes.length === 0) return;

	let existing: Record<string, TvProgress> = {};
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		if (raw) existing = JSON.parse(raw) as Record<string, TvProgress>;
	} catch {
		existing = {};
	}

	const now = Date.now();

	for (const ep of episodes) {
		if (!existing[ep.showId]) {
			existing[ep.showId] = { showId: ep.showId, episodes: [] };
		}

		const show = existing[ep.showId];
		const alreadyTracked = show.episodes.some(
			(e) =>
				e.seasonNumber === ep.seasonNumber && e.episodeNumber === ep.episodeNumber && !e.deletedAt,
		);

		if (!alreadyTracked) {
			show.episodes.push({
				seasonNumber: ep.seasonNumber,
				episodeNumber: ep.episodeNumber,
				watchedAt: ep.watchedAt,
				updatedAt: now,
				deletedAt: null,
			} as WatchedEpisode);
		}
	}

	// Cap local cache — keep most recently updated shows (full history in Turso)
	const LOCAL_SHOW_LIMIT = 200;
	const keys = Object.keys(existing);
	if (keys.length > LOCAL_SHOW_LIMIT) {
		const sorted = keys.sort((a, b) => {
			const aMax = Math.max(0, ...existing[a].episodes.map((e) => e.updatedAt));
			const bMax = Math.max(0, ...existing[b].episodes.map((e) => e.updatedAt));
			return bMax - aMax;
		});
		const trimmed: Record<string, TvProgress> = {};
		for (const key of sorted.slice(0, LOCAL_SHOW_LIMIT)) {
			trimmed[key] = existing[key];
		}
		localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
	} else {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(existing));
	}

	// Notify any mounted useTvProgress hooks of the change
	window.dispatchEvent(new StorageEvent("storage", { key: STORAGE_KEY }));
}
