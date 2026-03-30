import { Play, Star } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { tmdbBackdropUrl, tmdbPosterUrl } from "@/lib/constants";
import type { MediaCard } from "@/types/media";
import { PosterFallback } from "./poster-fallback";
import { RdBadge } from "./rd-badge";

interface FeaturedPickProps {
	media: MediaCard;
	backdropPath: string | null;
}

export function FeaturedPick({ media, backdropPath }: FeaturedPickProps) {
	const backdrop = tmdbBackdropUrl(backdropPath, "lg");
	const poster = tmdbPosterUrl(media.posterPath, "lg");

	return (
		<section className="relative min-h-[420px] overflow-hidden md:min-h-[520px]">
			{/* Backdrop image */}
			{backdrop && (
				<div className="group/feat absolute inset-0">
					<Image
						src={backdrop}
						alt=""
						fill
						sizes="100vw"
						className="object-cover brightness-[0.5] saturate-[1.3] transition-transform duration-[10s] ease-out group-hover/feat:scale-[1.03]"
					/>
				</div>
			)}

			{/* Gradient overlays */}
			<div
				className="absolute inset-0"
				style={{
					background: [
						"linear-gradient(to right, var(--background) 0%, var(--cinema-overlay-medium) 30%, transparent 55%, var(--cinema-overlay-medium) 80%, var(--background) 100%)",
						"linear-gradient(to top, var(--background) 0%, transparent 35%)",
						"linear-gradient(to bottom, var(--background) 0%, transparent 30%)",
					].join(", "),
				}}
			/>

			{/* Ambient glow behind poster — color-matched from the poster itself */}
			{poster ? (
				<div
					className="pointer-events-none absolute top-1/2 left-[10%] h-[500px] w-[400px] -translate-y-1/2 bg-cover bg-center opacity-[0.15] blur-[60px] saturate-[1.6]"
					style={{ backgroundImage: `url(${poster})` }}
				/>
			) : (
				<div
					className="pointer-events-none absolute top-1/2 left-[10%] h-[500px] w-[400px] -translate-y-1/2 opacity-[0.08] blur-[60px]"
					style={{ background: "radial-gradient(ellipse, var(--accent-gold), transparent 70%)" }}
				/>
			)}

			{/* Content */}
			<div className="relative z-10 mx-auto grid max-w-[1400px] items-center gap-8 px-4 py-10 md:grid-cols-[260px_1fr] md:gap-12 md:px-12 md:py-12">
				{/* Poster */}
				<Link href={`/title/${media.id}`} className="group/poster mx-auto block md:mx-0">
					<div className="relative w-[140px] sm:w-[200px] md:w-[260px]">
						{poster ? (
							<Image
								src={poster}
								alt={media.title}
								width={260}
								height={390}
								sizes="(max-width: 640px) 140px, (max-width: 768px) 200px, 260px"
								className="rounded-[14px] shadow-[0_20px_60px_rgba(0,0,0,0.7),0_0_0_1px_rgba(255,255,255,0.04)] transition-transform duration-500 ease-out group-hover/poster:rotate-[-2deg] group-hover/poster:-translate-y-2 group-hover/poster:scale-[1.03]"
							/>
						) : (
							<div className="aspect-[2/3] rounded-[14px]">
								<PosterFallback title={media.title} />
							</div>
						)}
						<RdBadge titleId={media.id} />
					</div>
				</Link>

				{/* Detail panel */}
				<div className="text-center md:text-left">
					<div className="mb-2.5 flex items-center justify-center gap-1.5 md:justify-start">
						<Star className="h-3 w-3 text-accent-gold" />
						<span className="text-[11px] font-bold uppercase tracking-[2px] text-accent-gold">
							Editor&apos;s Pick
						</span>
					</div>

					<h2 className="font-heading text-3xl font-bold leading-tight text-text-primary md:text-4xl">
						{media.title}
					</h2>

					{/* Tags */}
					<div className="mt-4 flex flex-wrap justify-center gap-2 md:justify-start">
						{media.genres.slice(0, 3).map((g) => (
							<span
								key={g}
								className="rounded-full border border-white/8 bg-white/6 px-4 py-1.5 text-xs font-medium text-text-secondary"
							>
								{g}
							</span>
						))}
						{media.year && (
							<span className="rounded-full border border-white/8 bg-white/6 px-4 py-1.5 text-xs font-medium text-text-secondary">
								{media.year}
							</span>
						)}
						{media.score !== null && media.score > 0 && (
							<span className="rounded-full border border-[rgba(52,209,191,0.2)] bg-[rgba(52,209,191,0.08)] px-4 py-1.5 text-xs font-medium text-accent-teal">
								★ {(media.score / 10).toFixed(1)}
							</span>
						)}
					</div>

					{media.overview && (
						<p className="mx-auto mt-4 max-w-[520px] text-[15px] leading-[1.75] text-text-secondary md:mx-0">
							{media.overview}
						</p>
					)}

					{/* CTAs */}
					<div className="mt-6 flex justify-center gap-2.5 md:justify-start">
						<Link
							href={`/title/${media.id}`}
							className="inline-flex items-center gap-2 rounded-[10px] bg-accent-red px-6 py-2.5 text-[13px] font-semibold text-white shadow-[0_4px_16px_var(--accent-red-glow)] transition-all duration-250 hover:-translate-y-0.5 hover:bg-[#ff6b75] hover:shadow-[0_8px_28px_var(--accent-red-glow)] active:scale-[0.97]"
						>
							<Play className="h-3.5 w-3.5 fill-current" />
							View Details
						</Link>
						<button
							type="button"
							className="rounded-[10px] border border-white/8 bg-white/6 px-6 py-2.5 text-[13px] font-semibold text-text-primary transition-all duration-250 hover:bg-white/10"
						>
							+ Watchlist
						</button>
					</div>
				</div>
			</div>
		</section>
	);
}
