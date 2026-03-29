import { Film, Tv } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import type { EnrichedDiaryEntry } from "@/app/api/stats/enrich/route";
import { AnimateIn } from "@/components/ui/animate-in";
import { tmdbPosterUrl } from "@/lib/constants";

interface TopItem {
	entry: {
		titleId: string;
		title: string;
		mediaType: "movie" | "tv";
		posterPath: string | null;
		rating: string;
	};
	count: number;
}

interface YirTopTenProps {
	top10: TopItem[];
	enrichedMap: Map<string, EnrichedDiaryEntry>;
	accent: string;
	year: number;
}

export function YirTopTen({ top10, enrichedMap, accent, year }: YirTopTenProps) {
	return (
		<AnimateIn>
			<section className="mx-auto max-w-[1400px] px-4 pt-10 md:pt-16 md:px-12">
				<p className="text-[11px] font-semibold uppercase tracking-[2px]" style={{ color: accent }}>
					Most Played
				</p>
				<h2 className="mt-2 font-heading text-3xl font-bold text-text-primary md:text-4xl">
					Your Top 10 of {year}
				</h2>
				<div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
					{top10.map(({ entry, count }, i) => {
						const enriched = enrichedMap.get(entry.titleId);
						const poster = tmdbPosterUrl(enriched?.posterPath || entry.posterPath, "lg");
						return (
							<Link
								key={entry.titleId}
								href={`/title/${entry.titleId}`}
								className="group relative overflow-hidden rounded-xl transition-all duration-[400ms] hover:-translate-y-1.5 hover:shadow-[0_16px_48px_rgba(0,0,0,0.5)]"
								style={{ animation: `fadeUp 0.4s ease-out ${0.05 + i * 0.04}s both` }}
							>
								<div className="relative aspect-[2/3]">
									{poster ? (
										<Image
											src={poster}
											alt={entry.title}
											fill
											sizes="(max-width: 640px) 50vw, 20vw"
											className="object-cover transition-transform duration-600 group-hover:scale-[1.06]"
										/>
									) : (
										<div className="flex h-full items-center justify-center bg-surface-raised">
											<Film className="h-8 w-8 text-text-muted" />
										</div>
									)}
								</div>

								{/* Rank badge */}
								<div
									className="absolute top-2 left-2 flex h-8 w-8 items-center justify-center rounded-lg font-heading text-sm font-bold text-white backdrop-blur-sm"
									style={{ background: i < 3 ? `${accent}cc` : "rgba(0,0,0,0.6)" }}
								>
									{i + 1}
								</div>

								{/* Bottom overlay */}
								<div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent p-3 pt-8">
									<h3 className="line-clamp-2 text-[13px] font-semibold text-white">
										{entry.title}
									</h3>
									<div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-white/80">
										{entry.mediaType === "tv" ? (
											<Tv className="h-2.5 w-2.5" />
										) : (
											<Film className="h-2.5 w-2.5" />
										)}
										<span>{count}× played</span>
										{entry.rating && <span>{entry.rating}</span>}
									</div>
								</div>
							</Link>
						);
					})}
				</div>
			</section>
		</AnimateIn>
	);
}
