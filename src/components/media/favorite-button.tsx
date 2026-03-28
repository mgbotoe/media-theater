"use client";

import { Heart } from "lucide-react";
import { useFavorites } from "@/lib/hooks/use-favorites";
import { cn } from "@/lib/utils";
import type { MediaCard } from "@/types/media";

interface FavoriteButtonProps {
	media: MediaCard;
	size?: "sm" | "md";
	className?: string;
}

export function FavoriteButton({ media, size = "sm", className }: FavoriteButtonProps) {
	const { isFavorite, toggleFavorite, loaded } = useFavorites();

	if (!loaded) return null;

	const active = isFavorite(media.id);
	const iconSize = size === "sm" ? "h-3.5 w-3.5" : "h-5 w-5";

	return (
		<button
			type="button"
			onClick={(e) => {
				e.preventDefault();
				e.stopPropagation();
				toggleFavorite(media);
			}}
			className={cn(
				"flex items-center justify-center rounded-full transition-all",
				size === "sm"
					? "h-7 w-7 bg-black/60 backdrop-blur-sm hover:bg-black/80"
					: "h-9 w-9 bg-surface-raised hover:bg-border",
				className,
			)}
			aria-label={active ? "Remove from favorites" : "Add to favorites"}
		>
			<Heart
				className={cn(
					iconSize,
					"transition-colors",
					active ? "fill-accent-red text-accent-red" : "text-white",
				)}
			/>
		</button>
	);
}
