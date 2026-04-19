import Link from "next/link";
import type { AniListSeasonalEntry } from "@/types/anilist";

interface AnimeCardProps {
	entry: AniListSeasonalEntry;
}

const FORMAT_LABELS: Record<string, string> = {
	TV: "TV",
	TV_SHORT: "TV Short",
	ONA: "ONA",
	OVA: "OVA",
	MOVIE: "Movie",
	SPECIAL: "Special",
	MUSIC: "Music",
};

function formatCountdown(nextAiringAt: number): string {
	const nowSec = Math.floor(Date.now() / 1000);
	const diff = nextAiringAt - nowSec;
	if (diff <= 0) return "Aired";
	const days = Math.floor(diff / 86400);
	const hours = Math.floor((diff % 86400) / 3600);
	if (days > 0) return `Airing in ${days}d ${hours}h`;
	const mins = Math.floor((diff % 3600) / 60);
	if (hours > 0) return `Airing in ${hours}h ${mins}m`;
	return `Airing in ${mins}m`;
}

function CardContent({
	entry,
	title,
	formatLabel,
}: {
	entry: AniListSeasonalEntry;
	title: string;
	formatLabel: string;
}) {
	return (
		<>
			<div className="relative aspect-[2/3] w-full overflow-hidden border border-rule bg-panel-2 transition-colors group-hover:border-brand">
				{entry.coverImage ? (
					<img
						src={entry.coverImage}
						alt={title}
						className="h-full w-full object-cover grayscale-[0.25] transition-all duration-300 group-hover:scale-[1.03] group-hover:grayscale-0"
						loading="lazy"
					/>
				) : (
					<div className="flex h-full w-full items-center justify-center">
						<span className="font-serif text-xs italic text-ink-faint">No image</span>
					</div>
				)}
				<span className="absolute top-2 right-2 border border-rule bg-[rgba(11,11,13,0.85)] px-1.5 py-0.5 font-mono text-[9px] tracking-[0.16em] text-ink uppercase backdrop-blur-sm">
					{formatLabel}
				</span>
				{entry.averageScore !== null && (
					<span className="absolute bottom-2 left-2 border border-rule bg-[rgba(11,11,13,0.85)] px-2 py-0.5 font-mono text-[10px] text-brand-ink tabular-nums backdrop-blur-sm">
						{entry.averageScore}
					</span>
				)}
			</div>
			<div className="flex flex-1 flex-col gap-1.5 pt-3">
				<h3 className="line-clamp-2 font-serif text-sm font-medium leading-snug text-ink transition-colors group-hover:text-brand-ink">
					{title}
				</h3>
				{entry.nextAiringAt !== null ? (
					<p className="font-mono text-[10px] tracking-[0.15em] text-brand-ink uppercase">
						Ep {entry.nextEpisode} · {formatCountdown(entry.nextAiringAt)}
					</p>
				) : (
					<p className="font-mono text-[10px] tracking-[0.15em] text-ink-faint uppercase">
						{entry.status.toLowerCase().replace("_", " ")}
					</p>
				)}
				{entry.airingDay && (
					<span className="w-fit border border-rule px-1.5 py-0.5 font-mono text-[9px] tracking-[0.16em] text-ink-faint uppercase">
						{entry.airingDay}s
					</span>
				)}
			</div>
		</>
	);
}

const CARD_CLASS = "group flex flex-col transition-all duration-200 hover:-translate-y-1";

export function AnimeCard({ entry }: AnimeCardProps) {
	const title = entry.titleEnglish ?? entry.titleRomaji;
	const formatLabel = FORMAT_LABELS[entry.format] ?? entry.format;

	if (entry.tmdbId) {
		return (
			<Link href={`/title/tv-${entry.tmdbId}`} className={CARD_CLASS}>
				<CardContent entry={entry} title={title} formatLabel={formatLabel} />
			</Link>
		);
	}

	return (
		<a
			href={`https://anilist.co/anime/${entry.anilistId}`}
			target="_blank"
			rel="noopener noreferrer"
			className={CARD_CLASS}
		>
			<CardContent entry={entry} title={title} formatLabel={formatLabel} />
		</a>
	);
}
