import Image from "next/image";

import { tmdbBackdropUrl } from "@/lib/constants";

interface TitleHeroProps {
	title: string;
	backdropPath: string | null;
}

/**
 * Editorial title backdrop — ember-tinted radial vignette + duotone gradient.
 * Tagline lives in TitleInfo now (used to be absolutely positioned here but
 * collided with the overlapping poster when the grid pulled -mt-16).
 */
export function TitleHero({ title, backdropPath }: TitleHeroProps) {
	const backdropUrl = tmdbBackdropUrl(backdropPath, "original");

	return (
		<section
			className="group/hero relative w-full overflow-hidden"
			style={{ aspectRatio: "21/8", maxHeight: 420 }}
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

			{/* Tagline moved into the info column (below the logo) so it doesn't
			    collide with the overlapping poster that sits at -mt-16. */}
		</section>
	);
}
