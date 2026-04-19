import Image from "next/image";
import Link from "next/link";

import { PosterFallback } from "@/components/media/poster-fallback";
import { AnimateIn } from "@/components/ui/animate-in";
import { tmdbPosterUrl } from "@/lib/constants";
import { SectionLabel } from "./shared";

interface TopTitle {
	titleId: string;
	title: string;
	posterPath: string | null;
	mediaType: string;
	count: number;
}

export function StatsTopWatched({ topTitles }: { topTitles: TopTitle[] }) {
	return (
		<AnimateIn>
			<section className="mx-auto max-w-[1400px] px-4 pt-10 md:pt-16 md:px-12">
				<SectionLabel label="Most Watched" />
				<h2 className="mt-2 font-serif text-3xl font-medium text-ink md:text-4xl">
					Your all-time <em className="italic text-brand-ink">favorites.</em>
				</h2>
				<div className="mt-8 scrollbar-hide flex gap-4 overflow-x-auto pb-4">
					{topTitles.map(({ titleId, title, posterPath, count }, i) => {
						const poster = tmdbPosterUrl(posterPath, "lg");
						return (
							<Link
								key={titleId}
								href={`/title/${titleId}`}
								className="group w-[160px] flex-shrink-0 md:w-[180px]"
								style={{ animation: `fadeUp 0.4s ease-out ${0.05 + i * 0.05}s both` }}
							>
								<div className="relative overflow-hidden transition-all duration-[400ms] group-hover:-translate-y-2">
									{poster ? (
										<Image
											src={poster}
											alt={title}
											width={180}
											height={270}
											className="aspect-[2/3] w-full object-cover transition-transform duration-600 group-hover:scale-[1.05]"
										/>
									) : (
										<div className="aspect-[2/3]">
											<PosterFallback title={title} />
										</div>
									)}
									{/* Rank badge */}
									<div className="absolute top-2 left-2 flex h-8 w-8 items-center justify-center bg-black/60 font-mono text-[10px] tracking-[0.1em] text-ink-faint backdrop-blur-sm">
										{i + 1}
									</div>
									{/* Play count */}
									<div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent px-3 pt-6 pb-2">
										<p className="text-xs font-bold text-white">{count}× played</p>
									</div>
								</div>
								<h4 className="mt-2.5 line-clamp-2 text-[13px] font-medium text-ink transition-colors group-hover:text-brand-ink">
									{title}
								</h4>
							</Link>
						);
					})}
				</div>
			</section>
		</AnimateIn>
	);
}
