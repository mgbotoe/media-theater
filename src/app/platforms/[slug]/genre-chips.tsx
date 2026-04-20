import Link from "next/link";
import { PLATFORM_GENRES } from "@/lib/platforms";

interface PlatformGenreChipsProps {
	platformTmdbId: string;
}

export function PlatformGenreChips({ platformTmdbId }: PlatformGenreChipsProps) {
	return (
		<div>
			<div className="mb-5 flex items-center gap-2 font-mono text-[11px] tracking-[0.2em] text-ink-faint uppercase">
				<span className="text-brand-ink">/02/</span>
				<span>Browse by genre</span>
			</div>
			<div className="flex flex-wrap gap-2">
				{PLATFORM_GENRES.map((genre) => (
					<Link
						key={genre.id}
						href={`/search?genre=${genre.id}&provider=${platformTmdbId}`}
						className="border border-rule bg-panel px-3.5 py-2 font-mono text-[10px] tracking-[0.16em] text-ink-dim uppercase transition-colors hover:border-brand hover:text-brand-ink"
					>
						{genre.label}
					</Link>
				))}
			</div>
		</div>
	);
}
