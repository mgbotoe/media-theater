import Link from "next/link";
import { SectionHeader } from "@/components/media/section-header";
import { PLATFORM_GENRES } from "@/lib/platforms";

interface PlatformGenreChipsProps {
	platformTmdbId: string;
}

export function PlatformGenreChips({ platformTmdbId }: PlatformGenreChipsProps) {
	return (
		<div>
			<SectionHeader title="Browse by Genre" icon="🎭" iconColor="purple" />
			<div className="flex flex-wrap gap-2">
				{PLATFORM_GENRES.map((genre) => (
					<Link
						key={genre.id}
						href={`/search?genre=${genre.id}&provider=${platformTmdbId}`}
						className="rounded-full border border-white/[0.08] bg-white/[0.04] px-4 py-2 text-sm font-medium text-text-secondary transition-all duration-200 hover:border-accent-purple/30 hover:bg-accent-purple/10 hover:text-text-primary"
					>
						{genre.label}
					</Link>
				))}
			</div>
		</div>
	);
}
