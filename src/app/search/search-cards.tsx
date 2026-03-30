"use client";

import { Film, Play, Tv } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { PosterFallback } from "@/components/media/poster-fallback";
import { RdBadge } from "@/components/media/rd-badge";
import { WatchedBadge } from "@/components/media/watched-badge";
import { tmdbPosterUrl } from "@/lib/constants";
import type { MediaCard } from "@/types/media";

/** Top result — wide hero card with backdrop + glass info overlay */
export function FeaturedResult({ media }: { media: MediaCard }) {
	const posterUrl = tmdbPosterUrl(media.posterPath, "lg");

	return (
		<Link
			href={`/title/${media.id}`}
			className="group relative block overflow-hidden rounded-2xl"
			style={{ animation: "fadeUp 0.5s ease-out both" }}
		>
			<div className="relative h-[220px] sm:h-[280px] md:h-[320px]">
				{posterUrl && (
					<Image
						src={posterUrl}
						alt={media.title}
						fill
						sizes="100vw"
						className="object-cover blur-[2px] brightness-[0.4] saturate-[1.4] transition-transform duration-[6s] ease-out group-hover:scale-[1.03]"
					/>
				)}
				<div
					className="absolute inset-0"
					style={{
						background:
							"linear-gradient(to right, var(--cinema-overlay-heavy) 0%, var(--cinema-overlay-light) 50%, var(--cinema-overlay-medium) 100%)",
					}}
				/>
			</div>

			<div className="absolute inset-0 flex items-center gap-6 px-6 md:gap-10 md:px-10">
				{posterUrl && (
					<div className="hidden flex-shrink-0 md:block">
						<Image
							src={posterUrl}
							alt={media.title}
							width={160}
							height={240}
							className="rounded-xl shadow-[0_16px_48px_rgba(0,0,0,0.6)] transition-transform duration-500 group-hover:-translate-y-1 group-hover:scale-[1.02]"
						/>
					</div>
				)}

				<div className="flex-1">
					<div className="mb-2 flex items-center gap-2">
						<span className="rounded-md bg-accent-red px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
							Top Result
						</span>
						<MediaTypeIcon mediaType={media.mediaType} />
					</div>

					<h2 className="font-heading text-2xl font-bold text-white md:text-3xl">{media.title}</h2>

					<p className="mt-1 text-[13px] text-text-muted">
						{[media.year, media.genres.slice(0, 3).join(", ")].filter(Boolean).join(" · ")}
					</p>

					{media.overview && (
						<p className="mt-3 line-clamp-2 max-w-[500px] text-sm leading-relaxed text-text-secondary">
							{media.overview}
						</p>
					)}

					<div className="mt-4 flex items-center gap-3">
						<span className="inline-flex items-center gap-2 rounded-[10px] bg-accent-red px-5 py-2 text-[13px] font-semibold text-white shadow-[0_4px_16px_var(--accent-red-glow)] transition-all duration-200 group-hover:-translate-y-0.5 group-hover:shadow-[0_8px_28px_var(--accent-red-glow)]">
							<Play className="h-3.5 w-3.5 fill-current" />
							View Details
						</span>
						{media.score !== null && media.score > 0 && (
							<span className="rounded-md border border-[rgba(52,209,191,0.2)] bg-[rgba(52,209,191,0.1)] px-2.5 py-1 font-heading text-sm font-bold text-accent-teal">
								{media.score}
							</span>
						)}
					</div>
				</div>
			</div>
		</Link>
	);
}

/** Spotlight card — larger with overlay info on hover */
export function SpotlightCard({ media, index }: { media: MediaCard; index: number }) {
	const posterUrl = tmdbPosterUrl(media.posterPath, "lg");

	return (
		<Link
			href={`/title/${media.id}`}
			className="group relative overflow-hidden rounded-xl transition-all duration-[400ms] ease-[cubic-bezier(0.22,0.61,0.36,1)] hover:-translate-y-1 hover:shadow-[0_16px_48px_rgba(0,0,0,0.5)]"
			style={{ animation: `fadeUp 0.4s ease-out ${0.1 + index * 0.06}s both` }}
		>
			<div className="relative aspect-[2/3]">
				{posterUrl ? (
					<Image
						src={posterUrl}
						alt={media.title}
						fill
						sizes="(max-width: 640px) 100vw, 33vw"
						className="object-cover transition-transform duration-600 ease-[cubic-bezier(0.22,0.61,0.36,1)] group-hover:scale-[1.06]"
					/>
				) : (
					<PosterFallback title={media.title} />
				)}
			</div>

			{media.score !== null && media.score > 0 && (
				<span className="absolute top-2.5 right-2.5 rounded-md border border-[rgba(52,209,191,0.2)] bg-black/45 px-2 py-0.5 font-heading text-xs font-bold text-accent-teal backdrop-blur-xl">
					{media.score}
				</span>
			)}

			<MediaTypeIcon mediaType={media.mediaType} className="absolute top-2.5 left-2.5" />
			<RdBadge titleId={media.id} />
			<WatchedBadge titleId={media.id} mediaType={media.mediaType} />

			{/* Hover overlay */}
			<div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-[var(--cinema-overlay-heavy)] via-[var(--cinema-overlay-light)] to-transparent p-4 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
				<h4 className="font-heading text-base font-semibold text-white">{media.title}</h4>
				<p className="mt-0.5 text-[11px] text-text-muted">
					{media.year}
					{media.genres.length > 0 && ` · ${media.genres.slice(0, 2).join(", ")}`}
				</p>
				{media.overview && (
					<p className="mt-2 line-clamp-2 text-xs leading-relaxed text-text-secondary">
						{media.overview}
					</p>
				)}
			</div>

			{/* Always-visible title */}
			<div className="pointer-events-none absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent px-3 pt-8 pb-2.5 transition-opacity duration-300 group-hover:opacity-0">
				<p className="text-[13px] font-semibold text-white">{media.title}</p>
				{media.year && <p className="text-[11px] text-text-muted">{media.year}</p>}
			</div>
		</Link>
	);
}

/** Standard grid card */
export function GridCard({ media, index }: { media: MediaCard; index: number }) {
	const posterUrl = tmdbPosterUrl(media.posterPath, "md");

	return (
		<Link
			href={`/title/${media.id}`}
			className="group cursor-pointer"
			style={{ animation: `fadeUp 0.35s ease-out ${0.05 + index * 0.02}s both` }}
		>
			<div className="relative overflow-hidden rounded-xl transition-all duration-[350ms] ease-out group-hover:-translate-y-1.5 group-hover:scale-[1.03] group-hover:shadow-[0_14px_36px_rgba(0,0,0,0.5),0_0_16px_var(--accent-purple-glow)]">
				{posterUrl ? (
					<Image
						src={posterUrl}
						alt={media.title}
						width={342}
						height={513}
						className="aspect-[2/3] w-full object-cover"
					/>
				) : (
					<div className="aspect-[2/3]">
						<PosterFallback title={media.title} />
					</div>
				)}

				<MediaTypeIcon mediaType={media.mediaType} className="absolute top-2 right-2" />

				{media.score !== null && media.score > 0 && (
					<div className="absolute bottom-2 left-2 rounded-md border border-[rgba(52,209,191,0.2)] bg-black/50 px-2 py-0.5 font-heading text-xs font-bold text-accent-teal backdrop-blur-lg">
						{media.score}
					</div>
				)}

				<RdBadge titleId={media.id} />
				<WatchedBadge titleId={media.id} mediaType={media.mediaType} />
			</div>

			<h4 className="mt-2.5 line-clamp-2 text-[13px] font-medium leading-[1.3] text-text-primary transition-colors duration-200 group-hover:text-accent-red">
				{media.title}
			</h4>
			{media.year && <span className="mt-0.5 block text-[11px] text-text-muted">{media.year}</span>}
		</Link>
	);
}

function MediaTypeIcon({
	mediaType,
	className = "",
}: {
	mediaType: "movie" | "tv";
	className?: string;
}) {
	return (
		<span
			className={`flex h-5 w-5 items-center justify-center rounded-full bg-black/50 backdrop-blur-sm ${className}`}
		>
			{mediaType === "tv" ? (
				<Tv className="h-2.5 w-2.5 text-accent-teal" />
			) : (
				<Film className="h-2.5 w-2.5 text-accent-gold" />
			)}
		</span>
	);
}
