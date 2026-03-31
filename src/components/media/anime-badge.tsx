interface AnimeBadgeProps {
	className?: string;
}

export function AnimeBadge({ className }: AnimeBadgeProps) {
	return (
		<span
			className={`rounded-[4px] bg-accent-purple/80 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white ${className ?? ""}`}
		>
			Anime
		</span>
	);
}
