import type { MediaIds } from "@/types/media";

interface TitleExternalLinksProps {
	ids: MediaIds;
	mediaType: "movie" | "tv";
}

const LINK_CONFIG = [
	{
		key: "imdb" as const,
		label: "IMDb",
		getUrl: (ids: MediaIds) => (ids.imdb ? `https://www.imdb.com/title/${ids.imdb}/` : null),
	},
	{
		key: "trakt" as const,
		label: "Trakt",
		getUrl: (ids: MediaIds, type: string) =>
			ids.trakt ? `https://trakt.tv/${type === "tv" ? "shows" : "movies"}/${ids.trakt}` : null,
	},
	{
		key: "tmdb" as const,
		label: "TMDB",
		getUrl: (ids: MediaIds, type: string) =>
			ids.tmdb ? `https://www.themoviedb.org/${type}/${ids.tmdb}` : null,
	},
	{
		key: "letterboxd" as const,
		label: "Letterboxd",
		getUrl: (ids: MediaIds, type: string) =>
			type === "movie" && ids.tmdb ? `https://letterboxd.com/tmdb/${ids.tmdb}/` : null,
	},
];

export function TitleExternalLinks({ ids, mediaType }: TitleExternalLinksProps) {
	const links = LINK_CONFIG.map((cfg) => ({
		label: cfg.label,
		url: cfg.getUrl(ids, mediaType),
	})).filter((l): l is { label: string; url: string } => l.url !== null);

	if (links.length === 0) return null;

	return (
		<div className="flex flex-wrap gap-2">
			{links.map((link) => (
				<a
					key={link.label}
					href={link.url}
					target="_blank"
					rel="noopener noreferrer"
					className="rounded-full border border-white/[0.08] px-3 py-1 text-[11px] font-medium text-text-muted transition-colors hover:border-accent-teal/30 hover:text-accent-teal"
				>
					{link.label} ↗
				</a>
			))}
		</div>
	);
}
