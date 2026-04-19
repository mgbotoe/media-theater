"use client";

import { ChevronDown, RotateCcw, Tv } from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";
import { tmdbPosterUrl } from "@/lib/constants";
import { useDismissedShows } from "@/lib/hooks/use-dismissed-shows";

interface ShowMeta {
	name: string;
	posterPath: string | null;
}

export function DismissedShows() {
	const { dismissedList, restore, loaded } = useDismissedShows();
	const [meta, setMeta] = useState<Record<number, ShowMeta>>({});
	const [expanded, setExpanded] = useState(false);

	// Fetch show names/posters for dismissed IDs
	useEffect(() => {
		if (!loaded || dismissedList.length === 0) return;

		const missing = dismissedList.filter((d) => !(d.tmdbId in meta));
		if (missing.length === 0) return;

		let cancelled = false;

		async function fetchMeta() {
			const results: Record<number, ShowMeta> = {};
			await Promise.all(
				missing.map(async (item) => {
					try {
						const res = await fetch(`/api/poster?type=tv&id=${item.tmdbId}`);
						if (!res.ok) return;
						const data = (await res.json()) as { posterPath: string | null; name: string | null };
						results[item.tmdbId] = {
							name: data.name ?? `Show #${item.tmdbId}`,
							posterPath: data.posterPath,
						};
					} catch {
						results[item.tmdbId] = { name: `Show #${item.tmdbId}`, posterPath: null };
					}
				}),
			);
			if (!cancelled) {
				setMeta((prev) => ({ ...prev, ...results }));
			}
		}

		fetchMeta();
		return () => {
			cancelled = true;
		};
	}, [loaded, dismissedList]); // eslint-disable-line react-hooks/exhaustive-deps

	if (!loaded || dismissedList.length === 0) return null;

	return (
		<section className="border border-rule bg-panel p-5 md:p-6">
			<button
				type="button"
				onClick={() => setExpanded((v) => !v)}
				className="flex w-full items-center justify-between"
			>
				<div>
					<div className="eyebrow mb-1 text-left">
						<span className="num">/05/</span> DISMISSED
					</div>
					<h2 className="font-serif text-2xl font-medium text-ink">
						Dismissed Shows ({dismissedList.length})
					</h2>
				</div>
				<ChevronDown
					className={`h-5 w-5 text-ink-faint transition-transform duration-200 ${expanded ? "rotate-180" : ""}`}
				/>
			</button>

			{expanded && (
				<div className="mt-4">
					<p className="mb-4 text-sm text-ink-faint">
						Shows hidden from Continue Watching and Pick Back Up. Restore them to make them visible
						again.
					</p>
					<div className="space-y-2">
						{dismissedList.map((item) => {
							const show = meta[item.tmdbId];
							const posterUrl = tmdbPosterUrl(show?.posterPath ?? null, "sm");

							return (
								<div
									key={item.tmdbId}
									className="flex items-center justify-between bg-panel-2 px-4 py-3"
								>
									<div className="flex items-center gap-3">
										{posterUrl ? (
											<Image
												src={posterUrl}
												alt={show?.name ?? ""}
												width={32}
												height={48}
												className="h-10 w-7 object-cover"
											/>
										) : (
											<div className="flex h-10 w-7 items-center justify-center bg-panel">
												<Tv className="h-3.5 w-3.5 text-ink-faint" />
											</div>
										)}
										<div>
											<span className="text-sm font-medium text-ink">
												{show?.name ?? `Show #${item.tmdbId}`}
											</span>
											<span className="ml-2 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-faint">
												Dismissed {new Date(item.dismissedAt).toLocaleDateString()}
											</span>
										</div>
									</div>
									<button
										type="button"
										onClick={() => restore(item.tmdbId)}
										className="inline-flex items-center gap-1.5 px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-dim transition-colors hover:text-ink"
									>
										<RotateCcw className="h-3 w-3" />
										Restore
									</button>
								</div>
							);
						})}
					</div>
				</div>
			)}
		</section>
	);
}
