import Image from "next/image";

import { tmdbBackdropUrl } from "@/lib/constants";

interface TitleHeroProps {
	title: string;
	backdropPath: string | null;
	tagline: string | null;
}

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
				<div className="h-full w-full bg-gradient-to-br from-accent-purple/20 via-surface to-accent-red/20" />
			)}

			{/* Gradient overlays */}
			<div
				className="absolute inset-0"
				style={{
					background: [
						"linear-gradient(to top, var(--background) 0%, var(--cinema-overlay-medium) 40%, var(--cinema-overlay-subtle) 100%)",
						"linear-gradient(to right, var(--cinema-overlay-medium) 0%, transparent 50%)",
					].join(", "),
				}}
			/>

			{/* Ambient glow */}
			<div
				className="pointer-events-none absolute bottom-0 left-0 h-[300px] w-[400px] blur-[60px] md:h-[400px] md:w-[500px]"
				style={{
					background:
						"radial-gradient(ellipse at bottom left, var(--accent-purple-glow), transparent 70%)",
				}}
			/>

			{tagline && (
				<p className="absolute bottom-6 left-4 z-10 max-w-[500px] text-[15px] italic text-text-muted md:left-12">
					&ldquo;{tagline}&rdquo;
				</p>
			)}
		</section>
	);
}
