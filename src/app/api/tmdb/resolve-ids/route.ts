import { NextResponse } from "next/server";
import { getMediaByImdbId } from "@/lib/mdblist";
import { findByExternalId } from "@/lib/tmdb";

const MAX_IDS_PER_REQUEST = 100;
const CONCURRENT_BATCH = 8;
const BATCH_DELAY_MS = 250;

type Resolved = Record<string, { tmdbId: number; type: "movie" | "tv" }>;

/** Pass 1: resolve via TMDB /find endpoint */
async function resolveTmdb(ids: string[]): Promise<{ resolved: Resolved; remaining: string[] }> {
	const resolved: Resolved = {};

	for (let i = 0; i < ids.length; i += CONCURRENT_BATCH) {
		const chunk = ids.slice(i, i + CONCURRENT_BATCH);

		const results = await Promise.allSettled(
			chunk.map(async (imdbId) => {
				try {
					const data = await findByExternalId(imdbId, "imdb_id");
					if (data.movie_results?.[0]?.id) {
						return { imdbId, tmdbId: data.movie_results[0].id, type: "movie" as const };
					}
					if (data.tv_results?.[0]?.id) {
						return { imdbId, tmdbId: data.tv_results[0].id, type: "tv" as const };
					}
					return null;
				} catch {
					return null;
				}
			}),
		);

		for (const result of results) {
			if (result.status === "fulfilled" && result.value) {
				resolved[result.value.imdbId] = {
					tmdbId: result.value.tmdbId,
					type: result.value.type,
				};
			}
		}

		if (i + CONCURRENT_BATCH < ids.length) {
			await new Promise((r) => setTimeout(r, BATCH_DELAY_MS));
		}
	}

	const remaining = ids.filter((id) => !resolved[id]);
	return { resolved, remaining };
}

/** Pass 2: resolve remaining via MDBList */
async function resolveMdblist(ids: string[]): Promise<Resolved> {
	const resolved: Resolved = {};

	for (let i = 0; i < ids.length; i += CONCURRENT_BATCH) {
		const chunk = ids.slice(i, i + CONCURRENT_BATCH);

		const results = await Promise.allSettled(
			chunk.map(async (imdbId) => {
				const info = await getMediaByImdbId(imdbId);
				if (info?.ids?.tmdb) {
					const type = info.type === "show" ? ("tv" as const) : ("movie" as const);
					return { imdbId, tmdbId: info.ids.tmdb, type };
				}
				return null;
			}),
		);

		for (const result of results) {
			if (result.status === "fulfilled" && result.value) {
				resolved[result.value.imdbId] = {
					tmdbId: result.value.tmdbId,
					type: result.value.type,
				};
			}
		}

		if (i + CONCURRENT_BATCH < ids.length) {
			await new Promise((r) => setTimeout(r, BATCH_DELAY_MS));
		}
	}

	return resolved;
}

export async function POST(request: Request) {
	const { imdbIds } = (await request.json()) as { imdbIds: unknown };

	if (!Array.isArray(imdbIds) || imdbIds.length === 0) {
		return NextResponse.json({ resolved: {} });
	}

	const ids = (imdbIds as string[]).slice(0, MAX_IDS_PER_REQUEST);

	// Pass 1: TMDB
	const { resolved, remaining } = await resolveTmdb(ids);
	const tmdbCount = Object.keys(resolved).length;

	// Pass 2: MDBList for anything TMDB couldn't resolve
	let mdblistCount = 0;
	if (remaining.length > 0) {
		const mdblistResolved = await resolveMdblist(remaining);
		mdblistCount = Object.keys(mdblistResolved).length;
		Object.assign(resolved, mdblistResolved);
	}

	const total = Object.keys(resolved).length;
	console.log(
		`[resolve-ids] ${total}/${ids.length} resolved (TMDB: ${tmdbCount}, MDBList: ${mdblistCount}, failed: ${ids.length - total})`,
	);

	return NextResponse.json({ resolved });
}
