"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { tmdbPosterUrl } from "@/lib/constants";
import { useDiary } from "@/lib/hooks/use-diary";
import { parseSlug } from "@/lib/utils";
import { PosterFallback } from "./poster-fallback";
import { ScrollRow } from "./scroll-row";
import { SectionHeader } from "./section-header";

/**
 * Recently Watched row — shows the user's last 15 unique titles.
 * Deduplicates by titleId and fetches missing posters via TMDB.
 */
export function RecentlyWatched() {
	const { entries, loaded } = useDiary();
	const [posters, setPosters] = useState<Record<string, string | null>>({});

	// Deduplicate: keep most recent watch per title
	const recent = (() => {
		if (!loaded || entries.length === 0) return [];
		const seen = new Set<string>();
		const deduped: typeof entries = [];
		const sorted = [...entries]
			.filter((e) => !e.deletedAt)
			.sort((a, b) => new Date(b.watchedAt).getTime() - new Date(a.watchedAt).getTime());
		for (const entry of sorted) {
			if (seen.has(entry.titleId)) continue;
			seen.add(entry.titleId);
			deduped.push(entry);
			if (deduped.length >= 15) break;
		}
		return deduped;
	})();

	// Fetch missing posters
	useEffect(() => {
		const missing = recent.filter((e) => !e.posterPath && !(e.titleId in posters));
		if (missing.length === 0) return;

		let cancelled = false;

		async function fetchPosters() {
			const batch = missing
				.slice(0, 15)
				.map((e) => {
					const parsed = parseSlug(e.titleId);
					return parsed ? { titleId: e.titleId, type: parsed.type, tmdbId: parsed.tmdbId } : null;
				})
				.filter((x): x is NonNullable<typeof x> => x !== null);

			const results: Record<string, string | null> = {};

			// Fetch in parallel, 5 at a time
			for (let i = 0; i < batch.length; i += 5) {
				if (cancelled) return;
				const chunk = batch.slice(i, i + 5);
				await Promise.all(
					chunk.map(async ({ titleId, type, tmdbId }) => {
						try {
							const res = await fetch(`/api/poster?type=${type}&id=${tmdbId}`);
							if (res.ok) {
								const data = (await res.json()) as { posterPath: string | null };
								results[titleId] = data.posterPath;
							} else {
								results[titleId] = null;
							}
						} catch {
							results[titleId] = null;
						}
					}),
				);
			}

			if (!cancelled) {
				setPosters((prev) => ({ ...prev, ...results }));
			}
		}

		fetchPosters();
		return () => {
			cancelled = true;
		};
	}, [recent.map((e) => e.titleId).join(",")]); // eslint-disable-line react-hooks/exhaustive-deps

	if (recent.length === 0) return null;

	return (
		<section>
			<SectionHeader title="Recently Watched" icon="◉" iconColor="teal" />
			<ScrollRow className="gap-3.5 py-1 pb-4">
				{recent.map((entry) => {
					const posterPath = entry.posterPath || posters[entry.titleId];
					const posterUrl = tmdbPosterUrl(posterPath ?? null, "sm");
					return (
						<Link
							key={entry.titleId}
							href={`/title/${entry.titleId}`}
							className="group w-[165px] flex-shrink-0 cursor-pointer"
						>
							<div className="relative overflow-hidden rounded-[10px] transition-all duration-[350ms] ease-out group-hover:-translate-y-1.5 group-hover:scale-[1.03] group-hover:shadow-[0_14px_36px_rgba(0,0,0,0.5),0_0_16px_var(--accent-purple-glow)]">
								{posterUrl ? (
									<div className="relative aspect-[2/3]">
										<div className="shimmer-skeleton absolute inset-0" />
										<Image
											src={posterUrl}
											alt={entry.title}
											width={165}
											height={248}
											sizes="165px"
											className="relative aspect-[2/3] w-full object-cover"
										/>
									</div>
								) : (
									<div className="aspect-[2/3]">
										<PosterFallback title={entry.title} />
									</div>
								)}
							</div>
							<h4 className="mt-2.5 line-clamp-2 text-[13px] font-medium leading-[1.3] text-text-primary transition-colors duration-200 group-hover:text-accent-red">
								{entry.title}
							</h4>
							{entry.year && (
								<span className="mt-0.5 block text-[11px] text-text-muted">{entry.year}</span>
							)}
						</Link>
					);
				})}
			</ScrollRow>
		</section>
	);
}
