"use client";

import { Check, Download, ExternalLink, Loader2, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";

import { importTvProgress } from "@/lib/hooks/tv-progress-import";
import { useAuth } from "@/lib/hooks/use-auth";
import { useDiary } from "@/lib/hooks/use-diary";
import { DEFAULT_IMPORT_RATING } from "@/lib/ratings";
import { slugify } from "@/lib/utils";
import type { TraktHistoryItem, TraktOAuthToken } from "@/types/trakt";

type ImportStep = "connect" | "syncing" | "done";

const TRAKT_TOKEN_KEY = "cinevault-trakt-token";
const TRAKT_USER_KEY = "cinevault-trakt-user";

function loadToken(): TraktOAuthToken | null {
	if (typeof window === "undefined") return null;
	try {
		const raw = localStorage.getItem(TRAKT_TOKEN_KEY);
		return raw ? (JSON.parse(raw) as TraktOAuthToken) : null;
	} catch {
		return null;
	}
}

function saveToken(token: TraktOAuthToken) {
	localStorage.setItem(TRAKT_TOKEN_KEY, JSON.stringify(token));
}

function convertTraktToEntries(history: TraktHistoryItem[]) {
	const entries = history
		.filter((item) => {
			if (item.type === "movie" && item.movie?.ids.tmdb) return true;
			if (item.type === "episode" && item.show?.ids.tmdb) return true;
			return false;
		})
		.map((item) => {
			if (item.type === "movie" && item.movie) {
				return {
					titleId: slugify("movie", item.movie.ids.tmdb!),
					title: item.movie.title,
					posterPath: null,
					mediaType: "movie" as const,
					year: item.movie.year,
					watchedAt: item.watched_at,
					rating: DEFAULT_IMPORT_RATING,
					notes: "Imported from Trakt",
				};
			}

			const show = item.show!;
			return {
				titleId: slugify("tv", show.ids.tmdb!),
				title: show.title,
				posterPath: null,
				mediaType: "tv" as const,
				year: show.year,
				watchedAt: item.watched_at,
				rating: DEFAULT_IMPORT_RATING,
				notes: `Imported from Trakt (S${item.episode?.season}E${item.episode?.number})`,
			};
		});

	// Deduplicate scrobble glitches: collapse watches of the same title within 2 hours
	const SCROBBLE_WINDOW_MS = 2 * 60 * 60 * 1000;
	const deduped: typeof entries = [];
	const lastSeen = new Map<string, number>();

	for (const entry of entries) {
		const prevTime = lastSeen.get(entry.titleId);
		const entryTime = new Date(entry.watchedAt).getTime();
		if (prevTime !== undefined && Math.abs(entryTime - prevTime) < SCROBBLE_WINDOW_MS) {
			continue; // Skip scrobble duplicate
		}
		lastSeen.set(entry.titleId, entryTime);
		deduped.push(entry);
	}

	return deduped;
}

export function TraktImport() {
	const { importEntries } = useDiary();
	const { logout: authLogout } = useAuth();
	const [step, setStep] = useState<ImportStep>("connect");
	const [token, setToken] = useState<TraktOAuthToken | null>(null);
	const [progress, setProgress] = useState({ current: 0, total: 0 });
	const [importedCount, setImportedCount] = useState(0);
	const [error, setError] = useState<string | null>(null);
	const [freshCallback, setFreshCallback] = useState(false);

	// Check for token from OAuth callback or localStorage
	useEffect(() => {
		const params = new URLSearchParams(window.location.search);

		// Check for token from OAuth callback query param
		const tokenParam = params.get("trakt_token");
		const userParam = params.get("trakt_user");
		if (tokenParam) {
			try {
				const newToken = JSON.parse(tokenParam) as TraktOAuthToken;
				saveToken(newToken);
				if (userParam) {
					localStorage.setItem(TRAKT_USER_KEY, userParam);
				}
				setToken(newToken);
				setFreshCallback(true);
				// Clean URL
				window.history.replaceState(null, "", "/settings");
				return;
			} catch {
				setError("Failed to parse Trakt token");
			}
		}

		// Check for existing token in localStorage
		const existing = loadToken();
		if (existing) {
			setToken(existing);
			return;
		}

		if (params.get("error")) {
			setError("Trakt authorization failed. Please try again.");
		}
	}, []);

	// Auto-sync immediately after OAuth callback
	useEffect(() => {
		if (freshCallback && token && step === "connect") {
			syncHistory();
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [freshCallback]);

	async function startConnect() {
		try {
			const res = await fetch("/api/trakt/auth-url");
			const data: { url: string } = await res.json();
			window.location.href = data.url;
		} catch {
			setError("Could not connect to Trakt. Please try again.");
		}
	}

	async function syncHistory() {
		if (!token) return;
		setStep("syncing");
		setError(null);

		try {
			let page = 1;
			let totalPages = 1;
			let totalImported = 0;

			while (page <= totalPages) {
				const res = await fetch("/api/trakt/history", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({
						accessToken: token.access_token,
						page,
						limit: 500,
					}),
				});

				if (!res.ok) throw new Error("Failed to fetch history");

				const data: { items: TraktHistoryItem[]; totalPages: number } = await res.json();
				totalPages = data.totalPages;
				setProgress({ current: page, total: totalPages });

				// Import diary entries (unique titles)
				const batch = convertTraktToEntries(data.items);
				if (batch.length > 0) {
					importEntries(batch);
					totalImported += batch.length;
				}

				// Import episode-level progress for TV shows
				const episodeBatch = data.items
					.filter((item) => item.type === "episode" && item.show?.ids.tmdb && item.episode)
					.map((item) => ({
						showId: slugify("tv", item.show!.ids.tmdb!),
						seasonNumber: item.episode!.season,
						episodeNumber: item.episode!.number,
						watchedAt: item.watched_at,
					}));
				if (episodeBatch.length > 0) {
					importTvProgress(episodeBatch);
				}

				page++;
			}

			setImportedCount(totalImported);
			setStep("done");
		} catch {
			setError("Failed to sync Trakt history. Please try again.");
			setStep("connect");
		}
	}

	function disconnect() {
		authLogout();
		localStorage.removeItem(TRAKT_TOKEN_KEY);
		setToken(null);
		setStep("connect");
		setImportedCount(0);
	}

	return (
		<section className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-5 md:p-6">
			<h2 className="mb-4 font-heading text-lg font-semibold text-text-primary">
				Trakt Watch History
			</h2>

			{error && (
				<div className="mb-4 rounded-xl border border-accent-red/20 bg-accent-red/5 px-4 py-2 text-sm text-accent-red">
					{error}
				</div>
			)}

			{step === "connect" && (
				<div className="space-y-4">
					<p className="text-sm text-text-secondary">
						Connect your Trakt account to sync your watch history. This powers your recommendations,
						stats, and year in review.
					</p>
					{token ? (
						<div className="space-y-3">
							<div className="flex items-center gap-2 text-sm text-accent-teal">
								<Check className="h-4 w-4" />
								Trakt account connected
							</div>
							<div className="flex gap-2">
								<button
									type="button"
									onClick={syncHistory}
									className="inline-flex items-center gap-2 rounded-[10px] bg-accent-teal/10 px-4 py-2 text-[13px] font-semibold text-accent-teal transition-all duration-200 hover:bg-accent-teal/20"
								>
									<RefreshCw className="h-3.5 w-3.5" />
									Sync Now
								</button>
								<button
									type="button"
									onClick={disconnect}
									className="rounded-[10px] border border-white/[0.08] bg-white/[0.06] px-4 py-2 text-[13px] font-semibold text-text-secondary transition-all duration-200 hover:text-accent-red"
								>
									Disconnect
								</button>
							</div>
						</div>
					) : (
						<button
							type="button"
							onClick={startConnect}
							className="inline-flex items-center gap-2 rounded-[10px] bg-accent-red px-5 py-2.5 text-[13px] font-semibold text-white shadow-[0_4px_16px_var(--accent-red-glow)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_8px_28px_var(--accent-red-glow)]"
						>
							<ExternalLink className="h-3.5 w-3.5" />
							Connect Trakt Account
						</button>
					)}
				</div>
			)}

			{step === "syncing" && (
				<div className="flex flex-col items-center gap-4 py-6">
					<Loader2 className="h-8 w-8 animate-spin text-accent-purple" />
					<p className="text-sm text-text-secondary">
						Syncing watch history... Page {progress.current} of {progress.total} (
						{(progress.current * 500).toLocaleString()}+ items)
					</p>
					<div className="h-2 w-56 overflow-hidden rounded-full border border-white/[0.06] bg-white/[0.03]">
						<div
							className="h-full rounded-full bg-accent-purple transition-all"
							style={{
								width: `${progress.total > 0 ? (progress.current / progress.total) * 100 : 0}%`,
							}}
						/>
					</div>
				</div>
			)}

			{step === "done" && (
				<div className="space-y-4 py-4 text-center">
					<div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-teal/10">
						<Check className="h-6 w-6 text-accent-teal" />
					</div>
					<p className="text-sm text-text-secondary">
						Synced <strong className="text-text-primary">{importedCount}</strong> watch events to
						your diary!
					</p>
					<p className="text-xs text-text-muted">Duplicates were automatically skipped.</p>
					<div className="flex justify-center gap-2">
						<button
							type="button"
							onClick={() => setStep("connect")}
							className="rounded-[10px] border border-white/[0.08] bg-white/[0.06] px-4 py-2 text-[13px] font-semibold text-text-secondary transition-all duration-200 hover:bg-white/10"
						>
							Done
						</button>
						<button
							type="button"
							onClick={syncHistory}
							className="inline-flex items-center gap-2 rounded-[10px] border border-white/[0.08] bg-white/[0.06] px-4 py-2 text-[13px] font-semibold text-text-secondary transition-all duration-200 hover:bg-white/10"
						>
							<RefreshCw className="h-3.5 w-3.5" />
							Sync Again
						</button>
					</div>
				</div>
			)}
		</section>
	);
}
