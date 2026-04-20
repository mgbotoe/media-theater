import { Film, Tv } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import type { EnrichedDiaryEntry } from "@/app/api/stats/enrich/route";
import { SafePoster } from "@/components/media/safe-poster";

interface WatchRevealProps {
	entry: {
		titleId: string;
		title: string;
		mediaType: "movie" | "tv";
		watchedAt: string;
		rating: string;
		posterPath: string | null;
	};
	enrichedMap: Map<string, EnrichedDiaryEntry>;
	label: string;
	accentColor: string;
}

export function WatchReveal({ entry, enrichedMap, label, accentColor }: WatchRevealProps) {
	const enriched = enrichedMap.get(entry.titleId);
	const backdrop = enriched?.backdropPath
		? `https://image.tmdb.org/t/p/original${enriched.backdropPath}`
		: null;
	const date = new Date(entry.watchedAt);
	const dateStr = date.toLocaleDateString("en-US", { month: "long", day: "numeric" });

	return (
		<section className="relative min-h-[50vh] overflow-hidden">
			{backdrop && (
				<>
					<Image
						src={backdrop}
						alt=""
						fill
						sizes="100vw"
						className="object-cover brightness-[0.35] saturate-[1.3]"
					/>
					<div
						className="absolute inset-0"
						style={{
							background:
								"linear-gradient(to bottom, var(--background) 0%, transparent 30%, transparent 70%, var(--background) 100%)",
						}}
					/>
				</>
			)}

			<div className="relative z-10 mx-auto flex max-w-[1400px] items-center gap-8 px-4 py-16 md:px-12 md:py-24">
				{entry.posterPath && (
					<Link href={`/title/${entry.titleId}`} className="group hidden flex-shrink-0 md:block">
						<SafePoster
							posterPath={entry.posterPath}
							title={entry.title}
							size="lg"
							width={180}
							height={270}
							className="transition-transform duration-500 group-hover:-translate-y-1 group-hover:scale-[1.02]"
						/>
					</Link>
				)}

				<div>
					<p className="font-mono text-[11px] uppercase tracking-[0.2em] text-ink-dim">{label}</p>
					<Link href={`/title/${entry.titleId}`}>
						<h2 className="mt-2 font-serif text-3xl font-medium text-ink transition-colors hover:text-brand-ink md:text-5xl">
							{entry.title}
						</h2>
					</Link>
					<div className="mt-3 flex items-center gap-3 text-sm text-ink-dim">
						{entry.mediaType === "tv" ? <Tv className="h-4 w-4" /> : <Film className="h-4 w-4" />}
						<span>{dateStr}</span>
						{entry.rating && <span className="text-lg">{entry.rating}</span>}
					</div>
					{enriched?.genres && enriched.genres.length > 0 && (
						<div className="mt-3 flex flex-wrap gap-1.5">
							{enriched.genres.slice(0, 4).map((g) => (
								<span
									key={g}
									className="rounded-[2px] px-3 py-0.5 text-[11px] font-medium"
									style={{ background: `${accentColor}15`, color: accentColor }}
								>
									{g}
								</span>
							))}
						</div>
					)}
				</div>
			</div>
		</section>
	);
}
