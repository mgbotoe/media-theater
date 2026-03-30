import Image from "next/image";
import Link from "next/link";

import { AnimateIn } from "@/components/ui/animate-in";
import { tmdbPosterUrl } from "@/lib/constants";
import type { DiaryEntry } from "@/lib/hooks/use-diary";
import { SectionLabel } from "./shared";

interface HiddenGem {
	entry: DiaryEntry;
	imdbScore: number;
}

interface StatsHiddenGemsProps {
	gems: HiddenGem[];
	accent?: string;
}

export function StatsHiddenGems({ gems, accent }: StatsHiddenGemsProps) {
	if (gems.length === 0) return null;

	const avgImdb = gems.reduce((sum, g) => sum + g.imdbScore, 0) / gems.length;
	const gapText =
		avgImdb < 5.5
			? `Your picks average ${(6.5 - avgImdb).toFixed(1)} points below the mainstream`
			: `You found gold where IMDb averaged just ${avgImdb.toFixed(1)}`;

	return (
		<AnimateIn>
			<section className="mx-auto max-w-[1400px] px-4 pt-10 md:pt-16 md:px-12">
				<SectionLabel label="Hidden Gems" color={accent} />
				<h2 className="mt-2 font-heading text-3xl font-bold text-text-primary md:text-4xl">
					You saw it before the crowd
				</h2>
				<p className="mt-1 text-sm text-text-muted">{gapText}</p>
				<div className="mt-5 md:mt-8 scrollbar-hide flex gap-4 overflow-x-auto pb-4">
					{gems.map(({ entry, imdbScore }, i) => {
						const poster = tmdbPosterUrl(entry.posterPath, "lg");
						return (
							<Link
								key={entry.titleId}
								href={`/title/${entry.titleId}`}
								className="group w-[150px] flex-shrink-0"
								style={{ animation: `fadeUp 0.4s ease-out ${0.05 + i * 0.06}s both` }}
							>
								<div className="relative overflow-hidden rounded-xl transition-all duration-[400ms] group-hover:-translate-y-1.5 group-hover:shadow-[0_16px_48px_rgba(0,0,0,0.5)]">
									{poster ? (
										<Image
											src={poster}
											alt={entry.title}
											width={150}
											height={225}
											className="aspect-[2/3] w-full object-cover transition-transform duration-600 group-hover:scale-[1.05]"
										/>
									) : (
										<div className="flex aspect-[2/3] items-center justify-center bg-surface-raised text-text-muted">
											{entry.title.slice(0, 2)}
										</div>
									)}
									{/* User rating */}
									<div className="absolute top-2 right-2 text-lg">{entry.rating}</div>
									{/* IMDb score badge */}
									<div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent px-3 pt-6 pb-2">
										<p className="text-[10px] text-white/80">IMDb {imdbScore.toFixed(1)}</p>
									</div>
								</div>
								<h4 className="mt-2 line-clamp-2 text-[13px] font-medium text-text-primary">
									{entry.title}
								</h4>
							</Link>
						);
					})}
				</div>
			</section>
		</AnimateIn>
	);
}
