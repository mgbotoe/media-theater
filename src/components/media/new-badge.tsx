import { cn } from "@/lib/utils";

interface NewBadgeProps {
	className?: string;
}

export function NewBadge({ className }: NewBadgeProps) {
	return (
		<span
			className={cn(
				"inline-flex items-center rounded-[2px] bg-brand px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wider text-white",
				className,
			)}
		>
			NEW
		</span>
	);
}
