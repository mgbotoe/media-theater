import { cn } from "@/lib/utils";
import type { MediaCard } from "@/types/media";
import { PosterCard } from "./poster-card";

interface PosterGridProps {
	items: MediaCard[];
	className?: string;
}

export function PosterGrid({ items, className }: PosterGridProps) {
	return (
		<div
			className={cn(
				"grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6",
				className,
			)}
		>
			{items.map((item, i) => (
				<PosterCard key={item.id || `grid-${i}`} media={item} priority={i < 6} />
			))}
		</div>
	);
}
