import { cn } from "@/lib/utils";

export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
	return <div className={cn("shimmer-skeleton rounded-lg", className)} {...props} />;
}

/** Poster-shaped skeleton for loading states in card rows */
export function PosterSkeleton({ className }: { className?: string }) {
	return <div className={cn("shimmer-skeleton aspect-[2/3] w-full rounded-lg", className)} />;
}
