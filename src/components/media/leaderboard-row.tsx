import Image from "next/image";
import Link from "next/link";
import { tmdbBackdropUrl, tmdbPosterUrl } from "@/lib/constants";
import type { MediaCard } from "@/types/media";
import { PosterFallback } from "./poster-fallback";
import { RdBadge } from "./rd-badge";
import { ScrollRow } from "./scroll-row";
import { WatchedBadge } from "./watched-badge";

interface LeaderboardRowProps {
	items: MediaCard[];
}

const RANK_STYLES = [
	"text-accent-gold [text-shadow:0_0_20px_rgba(224,146,46,0.4)]", // #1
	"text-text-secondary", // #2
	"text-text-secondary", // #3+
] as const;

export function LeaderboardRow({ items }: LeaderboardRowProps) {
	if (items.length < 3) return null;

	const [first, ...rest] = items;
	const runners = rest.slice(0, 9);

	return (
		<div className="space-y-3">
			{/* #1 — Large featured card with backdrop */}
			<LeaderboardHero media={first} />

			{/* #2–10 — Compact horizontal list */}
			<ScrollRow className="gap-2.5 pb-2">
				{runners.map((item, i) => (
					<LeaderboardCard key={item.id || `lb-${i}`} media={item} rank={i + 2} />
				))}
			</ScrollRow>
		</div>
	);
}

function LeaderboardHero({ media }: { media: MediaCard }) {
	const backdrop = tmdbBackdropUrl(media.backdropPath ?? null, "lg");
	const poster = tmdbPosterUrl(media.posterPath, "md");

	return (
		<Link
			href={`/title/${media.id}`}
			className="group relative flex min-h-[160px] items-end overflow-hidden rounded-2xl sm:min-h-[200px] md:min-h-[260px]"
		>
			{/* Backdrop */}
			{backdrop ? (
				<Image
					src={backdrop}
					alt=""
					fill
					sizes="(max-width: 768px) 100vw, 80vw"
					className="object-cover brightness-[0.45] saturate-[1.2] transition-transform duration-[8s] ease-out group-hover:scale-[1.04]"
				/>
			) : (
				<div className="absolute inset-0 bg-surface" />
			)}

			{/* Gradient overlay */}
			<div className="absolute inset-0 bg-gradient-to-t from-[var(--cinema-overlay-heavy)] via-[var(--cinema-overlay-light)] to-transparent" />

			{/* Gold glow for #1 */}
			<div
				className="pointer-events-none absolute bottom-0 left-0 h-[200px] w-[300px] opacity-[0.12]"
				style={{
					background:
						"radial-gradient(ellipse at bottom left, var(--accent-gold), transparent 70%)",
				}}
			/>

			{/* Content */}
			<div className="relative z-10 flex w-full items-end gap-4 p-4 md:gap-6 md:p-6">
				{/* Giant rank number */}
				<span className="font-heading text-[72px] font-black leading-none text-accent-gold md:text-[96px] [text-shadow:0_0_30px_rgba(224,146,46,0.3)]">
					1
				</span>

				{/* Poster thumbnail */}
				<div className="hidden w-[80px] flex-shrink-0 overflow-hidden rounded-lg shadow-lg md:block">
					{poster ? (
						<Image
							src={poster}
							alt={media.title}
							width={80}
							height={120}
							sizes="80px"
							className="aspect-[2/3] object-cover"
						/>
					) : (
						<div className="aspect-[2/3]">
							<PosterFallback title={media.title} />
						</div>
					)}
				</div>

				{/* Details */}
				<div className="min-w-0 flex-1">
					<h3 className="font-heading text-xl font-bold text-white md:text-2xl">{media.title}</h3>
					<div className="mt-1 flex flex-wrap items-center gap-2">
						{media.score !== null && media.score > 0 && (
							<span className="rounded-md border border-[rgba(224,146,46,0.3)] bg-[rgba(224,146,46,0.12)] px-2.5 py-0.5 font-heading text-sm font-bold text-accent-gold">
								★ {(media.score / 10).toFixed(1)}
							</span>
						)}
						{media.year && <span className="text-[13px] text-text-muted">{media.year}</span>}
						{media.genres.slice(0, 2).map((g) => (
							<span key={g} className="text-[13px] text-text-muted">
								{g}
							</span>
						))}
					</div>
				</div>

				<RdBadge titleId={media.id} />
				<WatchedBadge titleId={media.id} mediaType={media.mediaType} />
			</div>
		</Link>
	);
}

function LeaderboardCard({ media, rank }: { media: MediaCard; rank: number }) {
	const poster = tmdbPosterUrl(media.posterPath, "sm");
	const rankStyle = rank <= 3 ? RANK_STYLES[rank - 1] : RANK_STYLES[2];

	return (
		<Link
			href={`/title/${media.id}`}
			className="group flex w-[280px] flex-shrink-0 items-center gap-3 rounded-xl border border-white/[0.04] bg-white/[0.02] p-2.5 transition-all duration-300 hover:-translate-y-0.5 hover:border-white/[0.08] hover:bg-white/[0.05] hover:shadow-[0_8px_24px_rgba(0,0,0,0.3)] sm:w-[320px]"
		>
			{/* Rank number */}
			<span
				className={`w-[28px] flex-shrink-0 text-center font-heading text-[22px] font-black leading-none ${rankStyle}`}
			>
				{rank}
			</span>

			{/* Poster */}
			<div className="relative w-[48px] flex-shrink-0 overflow-hidden rounded-lg">
				{poster ? (
					<Image
						src={poster}
						alt={media.title}
						width={48}
						height={72}
						sizes="48px"
						className="aspect-[2/3] object-cover"
					/>
				) : (
					<div className="aspect-[2/3]">
						<PosterFallback title={media.title} />
					</div>
				)}
				<RdBadge titleId={media.id} />
			</div>

			{/* Info */}
			<div className="min-w-0 flex-1">
				<h4 className="truncate text-[13px] font-semibold text-text-primary transition-colors duration-200 group-hover:text-accent-red">
					{media.title}
				</h4>
				<div className="mt-0.5 flex items-center gap-1.5">
					{media.score !== null && media.score > 0 && (
						<span
							className={`text-[12px] font-bold ${rank <= 3 ? "text-accent-gold" : "text-accent-teal"}`}
						>
							★ {(media.score / 10).toFixed(1)}
						</span>
					)}
					{media.year && <span className="text-[11px] text-text-muted">{media.year}</span>}
				</div>
			</div>

			<WatchedBadge titleId={media.id} mediaType={media.mediaType} />
		</Link>
	);
}
