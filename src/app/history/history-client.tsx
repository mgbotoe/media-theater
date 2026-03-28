"use client";

import { BookOpen, Search, Trash2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { PosterFallback } from "@/components/media/poster-fallback";
import { tmdbPosterUrl } from "@/lib/constants";
import { useDiary } from "@/lib/hooks/use-diary";
import { isValidSlug } from "@/lib/utils";

export function HistoryClient() {
	const { entries, loaded, removeEntry } = useDiary();

	return (
		<div className="mx-auto max-w-7xl px-4 py-6 md:px-8">
			<div className="mb-6 flex items-center gap-3">
				<BookOpen className="h-6 w-6 text-accent-purple" />
				<h1 className="font-heading text-2xl font-bold text-text-primary">Watch Diary</h1>
				{loaded && entries.length > 0 && (
					<span className="rounded-full bg-surface-raised px-2.5 py-0.5 text-sm text-text-secondary">
						{entries.length}
					</span>
				)}
			</div>

			{!loaded ? (
				<p className="text-text-muted">Loading...</p>
			) : entries.length === 0 ? (
				<div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-center">
					<BookOpen className="h-12 w-12 text-text-muted" />
					<h2 className="font-heading text-xl font-bold text-text-primary">No entries yet</h2>
					<p className="max-w-md text-text-secondary">
						Visit a title and click &quot;Log in Diary&quot; to start tracking what you watch.
					</p>
					<Link
						href="/search"
						className="mt-2 inline-flex items-center gap-2 rounded-lg bg-surface-raised px-4 py-2 text-sm font-medium text-text-primary transition-colors hover:bg-border"
					>
						<Search className="h-4 w-4" />
						Find Something to Watch
					</Link>
				</div>
			) : (
				<div className="space-y-4">
					{entries.map((entry) => {
						const posterUrl = tmdbPosterUrl(entry.posterPath, "sm");
						const watchedDate = new Date(entry.watchedAt).toLocaleDateString("en-US", {
							month: "short",
							day: "numeric",
							year: "numeric",
						});
						const hasLink = isValidSlug(entry.titleId);

						return (
							<div
								key={entry.id}
								className="group flex gap-4 rounded-xl border border-border bg-surface p-4"
							>
								<div className="w-[60px] flex-shrink-0 overflow-hidden rounded-lg">
									{posterUrl ? (
										<Image
											src={posterUrl}
											alt={entry.title}
											width={60}
											height={90}
											className="w-full"
										/>
									) : (
										<PosterFallback title={entry.title} />
									)}
								</div>

								<div className="flex-1">
									<div className="flex items-start justify-between">
										<div>
											{hasLink ? (
												<Link
													href={`/title/${entry.titleId}`}
													className="font-heading text-sm font-bold text-text-primary hover:text-accent-purple"
												>
													{entry.title}
												</Link>
											) : (
												<span className="font-heading text-sm font-bold text-text-primary">
													{entry.title}
												</span>
											)}
											<p className="text-xs text-text-muted">
												{entry.year} · {entry.mediaType === "tv" ? "TV Show" : "Movie"}
											</p>
										</div>
										<span className="text-2xl">{entry.rating}</span>
									</div>

									{entry.notes && (
										<p className="mt-2 text-sm italic text-text-secondary">
											&quot;{entry.notes}&quot;
										</p>
									)}

									<div className="mt-2 flex items-center justify-between">
										<span className="text-[11px] text-text-muted">Watched {watchedDate}</span>
										<button
											type="button"
											onClick={() => {
												if (window.confirm("Remove this diary entry?")) {
													removeEntry(entry.id);
												}
											}}
											className="text-text-muted opacity-0 transition-opacity hover:text-accent-red group-hover:opacity-100"
											aria-label="Remove entry"
										>
											<Trash2 className="h-3.5 w-3.5" />
										</button>
									</div>
								</div>
							</div>
						);
					})}
				</div>
			)}
		</div>
	);
}
