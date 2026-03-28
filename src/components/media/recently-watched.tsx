"use client";

import Image from "next/image";
import Link from "next/link";
import { tmdbPosterUrl } from "@/lib/constants";
import { useDiary } from "@/lib/hooks/use-diary";
import { SectionHeader } from "./section-header";

/**
 * Recently Watched row — shows the user's last 15 diary entries.
 * Only renders when the user has watch history.
 */
export function RecentlyWatched() {
	const { entries, loaded } = useDiary();

	if (!loaded || entries.length === 0) return null;

	const recent = entries
		.filter((e) => !e.deletedAt)
		.sort((a, b) => new Date(b.watchedAt).getTime() - new Date(a.watchedAt).getTime())
		.slice(0, 15);

	if (recent.length === 0) return null;

	return (
		<section>
			<SectionHeader title="Recently Watched" icon="◉" iconColor="teal" />
			<div className="scrollbar-hide flex gap-3.5 overflow-x-auto py-1 pb-4">
				{recent.map((entry) => {
					const posterUrl = tmdbPosterUrl(entry.posterPath, "md");
					return (
						<Link
							key={entry.id}
							href={`/title/${entry.titleId}`}
							className="group w-[165px] flex-shrink-0 cursor-pointer"
						>
							<div className="relative overflow-hidden rounded-[10px] transition-all duration-[350ms] ease-out group-hover:-translate-y-1.5 group-hover:scale-[1.03] group-hover:shadow-[0_14px_36px_rgba(0,0,0,0.5),0_0_16px_var(--accent-purple-glow)]">
								{posterUrl ? (
									<Image
										src={posterUrl}
										alt={entry.title}
										width={165}
										height={248}
										className="aspect-[2/3] w-full object-cover"
									/>
								) : (
									<div className="flex aspect-[2/3] items-center justify-center rounded-[10px] bg-surface text-sm text-text-muted">
										{entry.title}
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
			</div>
		</section>
	);
}
