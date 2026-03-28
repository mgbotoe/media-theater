"use client";

import { Play } from "lucide-react";
import { useState } from "react";

interface TrailerEmbedProps {
	trailerUrl: string;
}

function extractYoutubeId(url: string): string | null {
	const patterns = [
		/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
	];
	for (const pattern of patterns) {
		const match = url.match(pattern);
		if (match) return match[1];
	}
	return null;
}

export function TrailerEmbed({ trailerUrl }: TrailerEmbedProps) {
	const [showPlayer, setShowPlayer] = useState(false);
	const videoId = extractYoutubeId(trailerUrl);

	if (!videoId) return null;

	const thumbnailUrl = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;

	return (
		<section>
			<h2 className="mb-3 font-heading text-xl font-bold text-text-primary">Trailer</h2>
			<div className="relative aspect-video max-w-2xl overflow-hidden rounded-xl bg-black">
				{showPlayer ? (
					<iframe
						src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`}
						title="Trailer"
						allow="autoplay; encrypted-media"
						allowFullScreen
						className="absolute inset-0 h-full w-full"
					/>
				) : (
					<button
						type="button"
						onClick={() => setShowPlayer(true)}
						className="group absolute inset-0 flex items-center justify-center"
					>
						{/* biome-ignore lint/a11y/noRedundantAlt: this is a video thumbnail */}
						<img
							src={thumbnailUrl}
							alt="Trailer thumbnail"
							className="absolute inset-0 h-full w-full object-cover"
						/>
						<div className="absolute inset-0 bg-black/30 transition-colors group-hover:bg-black/40" />
						<div className="relative flex h-16 w-16 items-center justify-center rounded-full bg-accent-red/90 shadow-lg transition-transform group-hover:scale-110">
							<Play className="h-7 w-7 fill-white text-white" />
						</div>
					</button>
				)}
			</div>
		</section>
	);
}
