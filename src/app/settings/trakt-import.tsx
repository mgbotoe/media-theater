"use client";

import { Check, Download, ExternalLink, Loader2, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useDiary } from "@/lib/hooks/use-diary";
import { DEFAULT_IMPORT_RATING } from "@/lib/ratings";
import { slugify } from "@/lib/utils";
import type { TraktHistoryItem, TraktOAuthToken } from "@/types/trakt";

type ImportStep = "connect" | "syncing" | "done";

const TRAKT_TOKEN_KEY = "cinevault-trakt-token";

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

	// Deduplicate by titleId (keep first occurrence = most recent watch)
	const seen = new Set<string>();
	return entries.filter((e) => {
		if (seen.has(e.titleId)) return false;
		seen.add(e.titleId);
		return true;
	});
}

export function TraktImport() {
	const { importEntries } = useDiary();
	const [step, setStep] = useState<ImportStep>("connect");
	const [token, setToken] = useState<TraktOAuthToken | null>(null);
	const [progress, setProgress] = useState({ current: 0, total: 0 });
	const [importedCount, setImportedCount] = useState(0);
	const [error, setError] = useState<string | null>(null);

	// Check for token from OAuth callback or localStorage
	useEffect(() => {
		const existing = loadToken();
		if (existing) {
			setToken(existing);
			return;
		}

		// Check hash for token from OAuth callback
		if (typeof window !== "undefined" && window.location.hash) {
			const hashParams = window.location.hash.slice(1);
			const tokenMatch = hashParams.match(/trakt_token=(.+)/);
			if (tokenMatch) {
				try {
					const newToken = JSON.parse(decodeURIComponent(tokenMatch[1])) as TraktOAuthToken;
					saveToken(newToken);
					setToken(newToken);
					window.history.replaceState(null, "", window.location.pathname);
				} catch {
					setError("Failed to parse Trakt token");
				}
			}
		}

		const params = new URLSearchParams(window.location.search);
		if (params.get("error")) {
			setError("Trakt authorization failed. Please try again.");
		}
	}, []);

	// Auto-sync when token is first set from OAuth callback
	useEffect(() => {
		if (token && window.location.pathname === "/settings") {
			const justConnected = !loadToken() || window.location.hash.includes("trakt_token");
			if (justConnected && step === "connect") {
				syncHistory();
			}
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [token]);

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
			const allItems: TraktHistoryItem[] = [];
			let page = 1;
			let totalPages = 1;

			while (page <= totalPages && page <= 10) {
				const res = await fetch("/api/trakt/history", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ accessToken: token.access_token, page }),
				});

				if (!res.ok) throw new Error("Failed to fetch history");

				const data: { items: TraktHistoryItem[]; totalPages: number } = await res.json();
				allItems.push(...data.items);
				totalPages = data.totalPages;
				setProgress({ current: page, total: Math.min(totalPages, 10) });
				page++;
			}

			// Auto-import immediately
			const entries = convertTraktToEntries(allItems);
			importEntries(entries);
			setImportedCount(entries.length);
			setStep("done");
		} catch {
			setError("Failed to sync Trakt history. Please try again.");
			setStep("connect");
		}
	}

	function disconnect() {
		localStorage.removeItem(TRAKT_TOKEN_KEY);
		setToken(null);
		setStep("connect");
		setImportedCount(0);
	}

	return (
		<section className="rounded-xl border border-border bg-surface p-6">
			<h2 className="mb-4 font-heading text-lg font-bold text-text-primary">Trakt Watch History</h2>

			{error && (
				<div className="mb-4 rounded-lg border border-accent-red/20 bg-accent-red/5 px-4 py-2 text-sm text-accent-red">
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
								<Button onClick={syncHistory}>
									<RefreshCw className="h-4 w-4" />
									Sync Now
								</Button>
								<Button variant="ghost" onClick={disconnect}>
									Disconnect
								</Button>
							</div>
						</div>
					) : (
						<Button onClick={startConnect}>
							<ExternalLink className="h-4 w-4" />
							Connect Trakt Account
						</Button>
					)}
				</div>
			)}

			{step === "syncing" && (
				<div className="flex flex-col items-center gap-3 py-4">
					<Loader2 className="h-8 w-8 animate-spin text-accent-purple" />
					<p className="text-sm text-text-secondary">
						Syncing watch history... Page {progress.current} of {progress.total}
					</p>
					<div className="h-2 w-48 overflow-hidden rounded-full bg-surface-raised">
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
				<div className="space-y-3 text-center">
					<Check className="mx-auto h-10 w-10 text-accent-teal" />
					<p className="text-sm text-text-secondary">
						Synced <strong>{importedCount}</strong> titles to your watch history!
					</p>
					<p className="text-xs text-text-muted">Duplicates were automatically skipped.</p>
					<div className="flex justify-center gap-2">
						<Button variant="ghost" onClick={() => setStep("connect")}>
							Done
						</Button>
						<Button variant="ghost" onClick={syncHistory}>
							<RefreshCw className="h-4 w-4" />
							Sync Again
						</Button>
					</div>
				</div>
			)}
		</section>
	);
}
