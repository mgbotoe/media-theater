import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { validateSyncRequest } from "@/lib/db/auth";
import { getTvDetails } from "@/lib/tmdb";
import { getTraktShowProgress, preloadTraktIds, resolveTraktId } from "@/lib/trakt-progress";
import type { TraktWatchedProgress } from "@/types/trakt";

const MAX_CONCURRENCY = 5;

interface ShowMeta {
	title: string;
	posterPath: string | null;
	backdropPath: string | null;
	episodeRuntime: number | null;
	status: string | null;
}

interface ProgressResult {
	progress: TraktWatchedProgress;
	remaining: number;
	show?: ShowMeta;
}

export async function GET(request: NextRequest) {
	const auth = await validateSyncRequest(request);
	if (!auth) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const raw = request.nextUrl.searchParams.get("tmdbIds");
	if (!raw) {
		return NextResponse.json({ error: "Missing tmdbIds" }, { status: 400 });
	}

	const includeMeta = request.nextUrl.searchParams.get("meta") === "true";

	const tmdbIds = raw
		.split(",")
		.map(Number)
		.filter((n) => !Number.isNaN(n) && n > 0);
	if (tmdbIds.length === 0) {
		return NextResponse.json({ results: {} });
	}

	// Use refreshed token if available
	const accessToken = auth.newToken ?? request.headers.get("Authorization")!.slice(7);

	// Preload known mappings from Turso
	await preloadTraktIds(tmdbIds);

	const results: Record<string, ProgressResult> = {};
	let rateLimited = false;

	// Concurrency limiter — workers pull from shared queue
	const queue = [...tmdbIds];

	async function processNext(): Promise<void> {
		while (queue.length > 0 && !rateLimited) {
			const tmdbId = queue.shift()!;
			const traktId = await resolveTraktId(tmdbId, accessToken);
			if (traktId === null) continue;

			try {
				const progress = await getTraktShowProgress(traktId, accessToken);
				if (progress) {
					const remaining = Math.max(0, progress.aired - progress.completed);
					const result: ProgressResult = { progress, remaining };

					// Optionally enrich with TMDB show metadata
					if (includeMeta) {
						try {
							const details = await getTvDetails(tmdbId);
							result.show = {
								title: details.name,
								posterPath: details.poster_path,
								backdropPath: details.backdrop_path,
								episodeRuntime: details.episode_run_time[0] || null,
								status: details.status,
							};
						} catch {
							// TMDB enrichment is non-critical
						}
					}

					results[String(tmdbId)] = result;
				}
			} catch (err) {
				if (err instanceof Error && err.message === "RATE_LIMITED") {
					rateLimited = true;
					return;
				}
			}
		}
	}

	// Launch up to MAX_CONCURRENCY workers
	const workers = Math.min(MAX_CONCURRENCY, tmdbIds.length);
	const promises: Promise<void>[] = [];
	for (let i = 0; i < workers; i++) {
		promises.push(processNext());
	}
	await Promise.all(promises);

	return NextResponse.json({
		results,
		...(rateLimited ? { partial: true } : {}),
		...(auth.newToken ? { newToken: auth.newToken } : {}),
	});
}
