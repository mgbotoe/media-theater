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
			<div className="relative aspect-[2/3] w-full overflow-hidden bg-surface-secondary">
				{entry.coverImage ? (
					<img
						src={entry.coverImage}
						alt={title}
						className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
						loading="lazy"
					/>
				) : (
					<div className="flex h-full w-full items-center justify-center text-text-muted">
						<span className="text-xs">No image</span>
					</div>
				)}
				<span className="absolute top-2 right-2 rounded-md bg-black/60 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white backdrop-blur-sm">
					{formatLabel}
				</span>
				{entry.averageScore !== null && (
					<span className="absolute bottom-2 left-2 rounded-md bg-black/60 px-1.5 py-0.5 text-[10px] font-bold text-accent-teal backdrop-blur-sm">
						{entry.averageScore}%
					</span>
				)}
			</div>
			<div className="flex flex-1 flex-col gap-1.5 p-3">
				<h3 className="line-clamp-2 text-[13px] font-semibold leading-snug text-text-primary transition-colors group-hover:text-accent-teal">
					{title}
				</h3>
				{entry.nextAiringAt !== null ? (
					<p className="text-[11px] font-medium text-accent-purple">
						Ep {entry.nextEpisode} &mdash; {formatCountdown(entry.nextAiringAt)}
					</p>
				) : (
					<p className="text-[11px] text-text-muted capitalize">
						{entry.status.toLowerCase().replace("_", " ")}
					</p>
				)}
				{entry.airingDay && (
					<span className="w-fit rounded-md border border-border px-1.5 py-0.5 text-[10px] text-text-muted">
						{entry.airingDay}s
					</span>
				)}
			</div>
		</>
	);
}

const CARD_CLASS =
	"group flex flex-col overflow-hidden rounded-xl border border-border bg-surface-secondary transition-all duration-200 hover:-translate-y-0.5 hover:border-accent-purple/20 hover:shadow-lg";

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
