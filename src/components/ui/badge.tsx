import { cn } from "@/lib/utils";

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
	variant?: "default" | "accent" | "outline";
}

export function Badge({ className, variant = "default", ...props }: BadgeProps) {
	return (
		<span
			className={cn(
				"inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
				variant === "default" && "bg-surface-raised text-text-secondary",
				variant === "accent" && "bg-accent-purple/10 text-accent-purple",
				variant === "outline" && "border border-border text-text-secondary",
				className,
			)}
			{...props}
		/>
	);
}
