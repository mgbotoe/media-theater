"use client";

import Image from "next/image";
import { useState } from "react";

interface PhotoGalleryProps {
	profiles: { file_path: string }[];
	personName: string;
}

/**
 * Horizontal scroll of alternate headshots. Hover = brand border. Click = lightbox.
 * Small, quiet. Only renders when there's more than 1 photo.
 */
export function PhotoGallery({ profiles, personName }: PhotoGalleryProps) {
	const [lightbox, setLightbox] = useState<string | null>(null);

	if (profiles.length <= 1) return null;

	return (
		<>
			<div className="mt-6 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:thin]">
				{profiles.slice(0, 8).map((p) => {
					const src = `https://image.tmdb.org/t/p/w185${p.file_path}`;
					return (
						<button
							key={p.file_path}
							type="button"
							onClick={() => setLightbox(`https://image.tmdb.org/t/p/h632${p.file_path}`)}
							className="relative h-[96px] w-[64px] flex-shrink-0 overflow-hidden border border-rule bg-panel transition-colors hover:border-brand focus-visible:border-brand focus-visible:outline-none"
							aria-label={`View photo of ${personName}`}
						>
							<Image
								src={src}
								alt=""
								fill
								sizes="64px"
								className="object-cover transition-all duration-300 hover:brightness-110"
							/>
						</button>
					);
				})}
			</div>

			{/* Lightbox overlay */}
			{lightbox && (
				<button
					type="button"
					onClick={() => setLightbox(null)}
					aria-label="Close photo"
					className="fixed inset-0 z-50 flex cursor-zoom-out items-center justify-center bg-[rgba(11,11,13,0.96)] p-8 backdrop-blur-md"
					style={{ animation: "fadeIn 0.2s ease-out" }}
				>
					{/* biome-ignore lint/performance/noImgElement: remote TMDB image, already-optimized URL */}
					<img
						src={lightbox}
						alt={personName}
						className="max-h-[90vh] max-w-[90vw] border border-rule object-contain"
					/>
				</button>
			)}
		</>
	);
}
