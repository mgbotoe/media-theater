import Image from "next/image";
import Link from "next/link";
import { tmdbPosterUrl } from "@/lib/constants";
import type { MediaCard } from "@/types/media";
import { PosterFallback } from "./poster-fallback";
import { RdBadge } from "./rd-badge";
import { SectionHeader } from "./section-header";
import { WatchedBadge } from "./watched-badge";

interface TiltPosterRowProps {
	title: string;
	items: MediaCard[];
	icon?: string;
	iconColor?: "red" | "teal" | "gold" | "purple";
	seeAllHref?: string;
}

/**
 * 3D tilt poster row — perspective cards with shine overlay + purple glow.
 * Matches prototype's `.pi` / `.poster-scroll` sections.
 */
export function TiltPosterRow({ title, items, icon, iconColor, seeAllHref }: TiltPosterRowProps) {
	if (items.length === 0) return null;

	return (
		<section>
			<SectionHeader title={title} icon={icon} iconColor={iconColor} seeAllHref={seeAllHref} />
			<div className="scrollbar-hide flex gap-[18px] overflow-x-auto py-2 pb-5">
				{items.map((item) => (
					<TiltCard key={item.id} media={item} />
				))}
			</div>
		</section>
	);
}

function TiltCard({ media }: { media: MediaCard }) {
	const posterUrl = tmdbPosterUrl(media.posterPath, "lg");

	return (
		<Link
			href={`/title/${media.id}`}
			className="group w-[185px] flex-shrink-0 cursor-pointer"
			style={{ perspective: "800px" }}
		>
			{/* 3D transform container */}
			<div className="relative overflow-hidden rounded-xl transition-all duration-500 ease-out md:[transform-style:preserve-3d] md:group-hover:[transform:rotateY(-4deg)_rotateX(2deg)_translateY(-8px)_scale(1.02)] md:group-hover:[box-shadow:14px_14px_40px_rgba(0,0,0,0.5),-3px_-3px_12px_var(--accent-purple-glow),0_0_24px_rgba(0,0,0,0.3)]">
				{posterUrl ? (
					<Image
						src={posterUrl}
						alt={media.title}
						width={185}
						height={278}
						className="aspect-[2/3] w-full object-cover"
					/>
				) : (
					<div className="aspect-[2/3]">
						<PosterFallback title={media.title} />
					</div>
				)}

				{/* RD + Watched badges */}
				<RdBadge titleId={media.id} />
				<WatchedBadge titleId={media.id} mediaType={media.mediaType} />

				{/* Shine overlay — desktop only */}
				<div className="pointer-events-none absolute inset-0 hidden bg-gradient-to-br from-white/16 to-transparent opacity-0 transition-opacity duration-500 ease-out group-hover:opacity-100 md:block" />

				{/* Glow underneath — desktop only */}
				<div
					className="pointer-events-none absolute -bottom-4 left-1/2 hidden h-[30px] w-3/4 -translate-x-1/2 opacity-0 blur-[14px] transition-opacity duration-500 ease-out group-hover:opacity-[0.35] md:block"
					style={{ background: "radial-gradient(ellipse, var(--accent-purple), transparent 70%)" }}
				/>
			</div>

			<h4 className="mt-3 text-center text-[13px] font-medium text-text-primary transition-colors duration-200 group-hover:text-accent-red">
				{media.title}
			</h4>
			{media.year && (
				<span className="mt-0.5 block text-center text-[11px] text-text-muted">{media.year}</span>
			)}
		</Link>
	);
}
