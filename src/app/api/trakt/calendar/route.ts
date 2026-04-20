import { and, eq, gt } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { validatePublicRead } from "@/lib/db/auth";
import { db } from "@/lib/db/client";
import { calendarEpisodes } from "@/lib/db/schema";
import { getTraktCalendar } from "@/lib/trakt";

const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour
const DEFAULT_PAST_DAYS = 7;
const DEFAULT_FUTURE_DAYS = 14;

export interface CalendarEpisode {
	showTitle: string;
	showTmdbId: number;
	posterPath: string | null;
	seasonNumber: number;
	episodeNumber: number;
	episodeTitle: string | null;
	airsAt: string;
	runtime: number | null;
}

export async function GET(request: NextRequest) {
	const auth = await validatePublicRead(request);
	if (!auth) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	try {
		const now = Date.now();
		const pastDays = Number(request.nextUrl.searchParams.get("past") ?? DEFAULT_PAST_DAYS);
		const futureDays = Number(request.nextUrl.searchParams.get("future") ?? DEFAULT_FUTURE_DAYS);
		const totalDays = pastDays + futureDays;

		const today = new Date();
		today.setHours(0, 0, 0, 0);
		const startDate = new Date(today);
		startDate.setDate(startDate.getDate() - pastDays);
		const startStr = startDate.toISOString().slice(0, 10);

		// Inclusive end boundary — end of the last day in the requested future range.
		const endDate = new Date(today);
		endDate.setDate(endDate.getDate() + futureDays);
		endDate.setHours(23, 59, 59, 999);
		const rangeStartMs = startDate.getTime();
		const rangeEndMs = endDate.getTime();

		// Check Turso cache freshness
		let episodes: CalendarEpisode[] = [];
		let cachedAt = 0;

		try {
			const cached = await db
				.select()
				.from(calendarEpisodes)
				.where(
					and(
						eq(calendarEpisodes.userId, auth.userId),
						gt(calendarEpisodes.cachedAt, now - CACHE_TTL_MS),
					),
				)
				.limit(1);

			if (cached.length > 0) {
				cachedAt = cached[0].cachedAt;
				const rows = await db
					.select()
					.from(calendarEpisodes)
					.where(eq(calendarEpisodes.userId, auth.userId))
					.all();

				episodes = rows.map((r) => ({
					showTitle: r.showTitle,
					showTmdbId: r.showTmdbId,
					posterPath: r.posterPath,
					seasonNumber: r.seasonNumber,
					episodeNumber: r.episodeNumber,
					episodeTitle: r.episodeTitle,
					airsAt: r.airsAt,
					runtime: r.runtime,
				}));
			}
		} catch {
			// cache miss — fetch fresh
		}

		// Cache miss or stale — fetch from Trakt (requires auth token)
		if (episodes.length === 0 && auth.accessToken) {
			const raw = await getTraktCalendar(auth.accessToken, startStr, totalDays);
			cachedAt = now;

			// Collect unique show TMDB IDs for poster enrichment
			const showPosters = new Map<number, string | null>();
			for (const item of raw) {
				const tmdbId = item.show.ids.tmdb;
				if (tmdbId && !showPosters.has(tmdbId)) {
					showPosters.set(tmdbId, null);
				}
			}

			// Batch fetch posters from enrichment cache
			if (showPosters.size > 0) {
				try {
					const { enrichmentCache } = await import("@/lib/db/schema");
					const { inArray } = await import("drizzle-orm");
					const titleIds = [...showPosters.keys()].map((id) => `tv-${id}`);
					const cached = await db
						.select({ titleId: enrichmentCache.titleId, posterPath: enrichmentCache.posterPath })
						.from(enrichmentCache)
						.where(inArray(enrichmentCache.titleId, titleIds));
					for (const row of cached) {
						const tmdbId = Number(row.titleId.replace("tv-", ""));
						if (row.posterPath) showPosters.set(tmdbId, row.posterPath);
					}
				} catch {
					// enrichment cache miss is non-fatal
				}
			}

			episodes = raw
				.filter((item) => item.show.ids.tmdb)
				.map((item) => ({
					showTitle: item.show.title,
					showTmdbId: item.show.ids.tmdb!,
					posterPath: showPosters.get(item.show.ids.tmdb!) ?? null,
					seasonNumber: item.episode.season,
					episodeNumber: item.episode.number,
					episodeTitle: item.episode.title || null,
					airsAt: item.first_aired,
					runtime: item.episode.runtime,
				}));

			// Upsert into Turso cache (fire-and-forget)
			Promise.all(
				episodes.map((ep) =>
					db
						.insert(calendarEpisodes)
						.values({
							userId: auth.userId,
							showTmdbId: ep.showTmdbId,
							showTitle: ep.showTitle,
							posterPath: ep.posterPath,
							seasonNumber: ep.seasonNumber,
							episodeNumber: ep.episodeNumber,
							episodeTitle: ep.episodeTitle,
							airsAt: ep.airsAt,
							runtime: ep.runtime,
							cachedAt: now,
						})
						.onConflictDoUpdate({
							target: [
								calendarEpisodes.userId,
								calendarEpisodes.showTmdbId,
								calendarEpisodes.seasonNumber,
								calendarEpisodes.episodeNumber,
							],
							set: {
								showTitle: ep.showTitle,
								posterPath: ep.posterPath,
								episodeTitle: ep.episodeTitle,
								airsAt: ep.airsAt,
								runtime: ep.runtime,
								cachedAt: now,
							},
						}),
				),
			).catch((err) => console.error("[Calendar] cache write failed:", err));
		}

		// Filter cached/returned episodes to the requested [past, future] window.
		// The cache holds the union of all prior fetches, but every response must
		// respect the caller's range params.
		const filteredEpisodes = episodes.filter((ep) => {
			const t = new Date(ep.airsAt).getTime();
			return Number.isFinite(t) && t >= rangeStartMs && t <= rangeEndMs;
		});

		return NextResponse.json({
			episodes: filteredEpisodes,
			cachedAt,
			...(auth.newToken ? { newToken: auth.newToken } : {}),
		});
	} catch (error) {
		console.error("Calendar API error:", error);
		return NextResponse.json({ error: "Failed to fetch calendar" }, { status: 500 });
	}
}
