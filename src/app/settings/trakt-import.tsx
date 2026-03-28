"use client";

import { Check, Download, ExternalLink, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useDiary } from "@/lib/hooks/use-diary";
import { slugify } from "@/lib/utils";
import type { TraktHistoryItem, TraktOAuthToken } from "@/types/trakt";

type ImportStep = "connect" | "fetching" | "preview" | "importing" | "done";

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

export function TraktImport() {
	const { importEntries } = useDiary();
	const [step, setStep] = useState<ImportStep>("connect");
	const [token, setToken] = useState<TraktOAuthToken | null>(null);
	const [history, setHistory] = useState<TraktHistoryItem[]>([]);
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
					// Clean hash
					window.history.replaceState(null, "", window.location.pathname);
				} catch {
					setError("Failed to parse Trakt token");
				}
			}
		}

		// Check for error
		const params = new URLSearchParams(window.location.search);
		if (params.get("error")) {
			setError("Trakt authorization failed. Please try again.");
		}
	}, []);

	async function startConnect() {
		const redirectUri = `${window.location.origin}/api/trakt/callback`;
		const clientId = await fetch("/api/trakt/auth-url")
			.then((r) => r.text())
			.catch(() => "");

		// Build auth URL client-side
		window.location.href = `https://api.trakt.tv/oauth/authorize?response_type=code&client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}`;
	}

	async function fetchHistory() {
		if (!token) return;
		setStep("fetching");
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

			setHistory(allItems);
			setStep("preview");
		} catch {
			setError("Failed to fetch Trakt history. Please try reconnecting.");
			setStep("connect");
		}
	}

	function doImport() {
		setStep("importing");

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
						rating: "\u{1F60A}",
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
					rating: "\u{1F60A}",
					notes: `Imported from Trakt (S${item.episode?.season}E${item.episode?.number})`,
				};
			});

		// Deduplicate by titleId (keep first occurrence = most recent watch)
		const seen = new Set<string>();
		const deduped = entries.filter((e) => {
			if (seen.has(e.titleId)) return false;
			seen.add(e.titleId);
			return true;
		});

		importEntries(deduped);
		setImportedCount(deduped.length);
		setStep("done");
	}

	return (
		<section className="rounded-xl border border-border bg-surface p-6">
			<h2 className="mb-4 font-heading text-lg font-bold text-text-primary">Import from Trakt</h2>

			{error && (
				<div className="mb-4 rounded-lg border border-accent-red/20 bg-accent-red/5 px-4 py-2 text-sm text-accent-red">
					{error}
				</div>
			)}

			{step === "connect" && (
				<div className="space-y-4">
					<p className="text-sm text-text-secondary">
						Connect your Trakt account to import your watch history into your CineVault diary.
					</p>
					{token ? (
						<div className="space-y-3">
							<div className="flex items-center gap-2 text-sm text-accent-teal">
								<Check className="h-4 w-4" />
								Trakt account connected
							</div>
							<Button onClick={fetchHistory}>
								<Download className="h-4 w-4" />
								Fetch Watch History
							</Button>
						</div>
					) : (
						<Button onClick={startConnect}>
							<ExternalLink className="h-4 w-4" />
							Connect Trakt Account
						</Button>
					)}
				</div>
			)}

			{step === "fetching" && (
				<div className="flex flex-col items-center gap-3 py-4">
					<Loader2 className="h-8 w-8 animate-spin text-accent-purple" />
					<p className="text-sm text-text-secondary">
						Fetching history... Page {progress.current} of {progress.total}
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

			{step === "preview" && (
				<div className="space-y-4">
					<p className="text-sm text-text-secondary">
						Found <strong>{history.length}</strong> items in your Trakt history. Duplicates will be
						automatically skipped.
					</p>
					<div className="flex gap-3">
						<Button onClick={doImport}>
							<Download className="h-4 w-4" />
							Import to Diary
						</Button>
						<Button variant="ghost" onClick={() => setStep("connect")}>
							Cancel
						</Button>
					</div>
				</div>
			)}

			{step === "importing" && (
				<div className="flex flex-col items-center gap-3 py-4">
					<Loader2 className="h-8 w-8 animate-spin text-accent-teal" />
					<p className="text-sm text-text-secondary">Importing entries...</p>
				</div>
			)}

			{step === "done" && (
				<div className="space-y-3 text-center">
					<Check className="mx-auto h-10 w-10 text-accent-teal" />
					<p className="text-sm text-text-secondary">
						Successfully imported <strong>{importedCount}</strong> entries to your diary!
					</p>
					<Button variant="ghost" onClick={() => setStep("connect")}>
						Done
					</Button>
				</div>
			)}
		</section>
	);
}
