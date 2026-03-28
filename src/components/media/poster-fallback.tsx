import { Film } from "lucide-react";

import { cn } from "@/lib/utils";

interface PosterFallbackProps {
	title: string;
	className?: string;
}

export function PosterFallback({ title, className }: PosterFallbackProps) {
	return (
		<div
			className={cn(
				"flex aspect-[2/3] flex-col items-center justify-center gap-3 rounded-lg bg-gradient-to-br from-accent-purple/20 via-surface-raised to-accent-red/20 p-4",
				className,
			)}
		>
			<Film className="h-10 w-10 text-text-muted" />
			<p className="line-clamp-3 text-center text-sm font-medium text-text-secondary">{title}</p>
		</div>
	);
}
