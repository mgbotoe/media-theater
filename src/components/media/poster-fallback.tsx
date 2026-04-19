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
				"flex aspect-[2/3] flex-col items-center justify-center gap-3 rounded-[2px] bg-gradient-to-br from-brand/20 via-panel-2 to-brand/20 p-4",
				className,
			)}
		>
			<Film className="h-10 w-10 text-ink-faint" />
			<p className="line-clamp-3 text-center text-sm font-medium text-ink-dim">{title}</p>
		</div>
	);
}
