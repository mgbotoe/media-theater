import { tmdbPosterUrl } from "@/lib/constants";

interface AmbientSectionProps {
	/** TMDB poster_path (relative, e.g. "/abc123.jpg") */
	posterPath: string | null | undefined;
	children: React.ReactNode;
	className?: string;
}

/**
 * Section wrapper with a blurred poster from the first item as ambient backdrop.
 * Creates a cinematic glow behind the section content.
 */
export function AmbientSection({ posterPath, children, className = "" }: AmbientSectionProps) {
	const imageUrl = posterPath ? tmdbPosterUrl(posterPath, "md") : null;

	return (
		<section className={`relative overflow-hidden ${className}`}>
			{imageUrl && (
				<>
					<div
						className="absolute inset-[-40px] bg-cover bg-center opacity-40 blur-[60px] brightness-[0.25] saturate-[1.3]"
						style={{ backgroundImage: `url(${imageUrl})` }}
					/>
					<div
						className="absolute inset-0"
						style={{
							background: [
								"linear-gradient(to bottom, var(--background) 0%, transparent 25%, transparent 75%, var(--background) 100%)",
								"linear-gradient(to right, var(--background) 0%, transparent 15%, transparent 85%, var(--background) 100%)",
							].join(", "),
						}}
					/>
				</>
			)}
			<div className="relative z-10">{children}</div>
		</section>
	);
}
