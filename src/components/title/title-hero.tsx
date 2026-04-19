import Image from "next/image";

import { tmdbBackdropUrl } from "@/lib/constants";

interface TitleHeroProps {
	title: string;
	backdropPath: string | null;
	tagline: string | null;
}

/**
 * Editorial title backdrop — ember-tinted radial vignette, duotone-ready
 * gradient, Fraunces italic tagline overlay.
 */
export function TitleHero({ title, backdropPath, tagline }: TitleHeroProps) {
	const backdropUrl = tmdbBackdropUrl(backdropPath, "original");

	return (
		<section
			className="group/hero relative w-full overflow-hidden"
			style={{ aspectRatio: "21/9", maxHeight: 560 }}
		>
			{backdropUrl ? (
				<Image
					src={backdropUrl}
					alt={title}
					fill
					sizes="100vw"
					className="object-cover object-[center_20%] transition-transform duration-[10s] ease-out group-hover/hero:scale-[1.03]"
					priority
				/>
			) : (
				<div className="h-full w-full bg-gradient-to-br from-panel via-background to-panel-2" />
			)}

			{/* Gradient overlays — editorial noir */}
			<div
				className="absolute inset-0"
				style={{
					background: [
						"linear-gradient(to top, var(--background) 0%, color-mix(in oklch, var(--background), transparent 40%) 40%, transparent 100%)",
						"linear-gradient(to right, color-mix(in oklch, var(--background), transparent 35%) 0%, transparent 50%)",
					].join(", "),
				}}
			/>

			{/* Ember radial glow bottom-left */}
			<div
				className="pointer-events-none absolute bottom-0 left-0 h-[350px] w-[500px] blur-[80px] md:h-[450px] md:w-[650px]"
				style={{
					background:
						"radial-gradient(ellipse at bottom left, color-mix(in oklch, var(--brand) 18%, transparent) 0%, transparent 65%)",
				}}
			/>

			{tagline && (
				<p className="absolute bottom-6 left-4 z-10 max-w-[500px] font-serif text-[16px] italic text-ink-dim md:left-12 md:text-[18px]">
					&ldquo;{tagline}&rdquo;
				</p>
			)}
		</section>
	);
}
