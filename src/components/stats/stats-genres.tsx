import Image from "next/image";

import { AnimateIn } from "@/components/ui/animate-in";
import { SectionLabel } from "./shared";

interface GenreItem {
	genre: string;
	count: number;
	backdropPath: string | null;
}

export function StatsGenres({
	genreData,
	totalEntries,
}: {
	genreData: GenreItem[];
	totalEntries: number;
}) {
	return (
		<AnimateIn>
			<section className="mx-auto max-w-[1400px] px-4 pt-10 md:pt-16 md:px-12">
				<SectionLabel label="Your Genres" />
				<h2 className="mt-2 font-heading text-3xl font-bold text-text-primary md:text-4xl">
					What draws you in
				</h2>
				<div className="mt-5 md:mt-8 grid grid-cols-2 gap-3 md:grid-cols-3">
					{genreData.map(({ genre, count, backdropPath }, i) => {
						const percent = Math.round((count / totalEntries) * 100);
						return (
							<div
								key={genre}
								className="group relative h-36 overflow-hidden rounded-2xl border border-white/[0.06] transition-all duration-400 hover:-translate-y-1 hover:shadow-[0_16px_48px_rgba(0,0,0,0.5)] sm:h-44 md:h-56"
								style={{ animation: `fadeUp 0.4s ease-out ${0.05 + i * 0.05}s both` }}
							>
								{backdropPath ? (
									<Image
										src={`https://image.tmdb.org/t/p/w1280${backdropPath}`}
										alt={genre}
										fill
										sizes="(max-width: 768px) 50vw, 33vw"
										className="object-cover brightness-[0.55] saturate-[1.2] transition-transform duration-600 group-hover:scale-[1.08]"
									/>
								) : (
									<div className="absolute inset-0 bg-surface" />
								)}
								<div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 via-40% to-transparent" />
								<div className="absolute bottom-0 left-0 right-0 p-3 sm:p-4 md:p-5">
									<h3 className="font-heading text-base font-bold text-white sm:text-lg md:text-xl">
										{genre}
									</h3>
									<p className="mt-0.5 text-xs text-white/80 sm:mt-1 sm:text-sm">
										{count} plays · {percent}%
									</p>
									<div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-white/10">
										<div
											className="h-full rounded-full bg-accent-purple"
											style={{ width: `${percent}%` }}
										/>
									</div>
								</div>
							</div>
						);
					})}
				</div>
			</section>
		</AnimateIn>
	);
}
