import { cn } from "@/lib/utils";

interface NewBadgeProps {
	className?: string;
}

export function NewBadge({ className }: NewBadgeProps) {
	return (
		<span
			className={cn(
				"inline-flex items-center rounded-full bg-accent-red px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white",
				className,
			)}
		>
			NEW
		</span>
	);
}
