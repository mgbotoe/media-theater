"use client";

import { Play, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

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
	const [open, setOpen] = useState(false);
	const videoId = extractYoutubeId(trailerUrl);

	const close = useCallback(() => setOpen(false), []);

	// Close on Escape
	useEffect(() => {
		if (!open) return;
		function handleKey(e: KeyboardEvent) {
			if (e.key === "Escape") close();
		}
		document.addEventListener("keydown", handleKey);
		document.body.style.overflow = "hidden";
		return () => {
			document.removeEventListener("keydown", handleKey);
			document.body.style.overflow = "";
		};
	}, [open, close]);

	if (!videoId) return null;

	return (
		<>
			<button
				type="button"
				onClick={() => setOpen(true)}
				className="inline-flex items-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.04] px-4 py-2.5 text-[13px] font-medium text-text-secondary transition-all duration-200 hover:border-accent-red/30 hover:bg-accent-red/10 hover:text-white"
			>
				<Play className="h-4 w-4 fill-current" />
				Watch Trailer
			</button>

			{/* Modal */}
			{open && (
				<div
					role="dialog"
					aria-modal="true"
					className="fixed inset-0 z-50 flex items-center justify-center p-4"
					onClick={close}
					onKeyDown={(e) => {
						if (e.key === "Escape") close();
					}}
				>
					{/* Backdrop */}
					<div className="absolute inset-0 bg-black/85 backdrop-blur-sm" />

					{/* Content */}
					<div
						className="relative w-full max-w-5xl"
						onClick={(e) => e.stopPropagation()}
						onKeyDown={(e) => e.stopPropagation()}
					>
						{/* Close button */}
						<button
							type="button"
							onClick={close}
							aria-label="Close trailer"
							className="absolute -top-12 right-0 flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
						>
							<X className="h-5 w-5" />
						</button>

						{/* Video */}
						<div className="aspect-video w-full overflow-hidden rounded-xl bg-black shadow-[0_32px_80px_rgba(0,0,0,0.6)]">
							<iframe
								src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`}
								title="Trailer"
								allow="autoplay; encrypted-media"
								allowFullScreen
								className="h-full w-full"
							/>
						</div>
					</div>
				</div>
			)}
		</>
	);
}
