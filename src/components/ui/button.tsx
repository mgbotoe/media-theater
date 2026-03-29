import { cn } from "@/lib/utils";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
	variant?: "primary" | "secondary" | "ghost" | "teal" | "purple" | "ghost-danger" | "outline";
	size?: "sm" | "md" | "lg";
}

export function Button({ className, variant = "primary", size = "md", ...props }: ButtonProps) {
	return (
		<button
			type="button"
			className={cn(
				"inline-flex items-center justify-center rounded-[10px] font-semibold transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-purple disabled:pointer-events-none disabled:opacity-50",
				variant === "primary" && "bg-accent-red text-white hover:bg-accent-red/90",
				variant === "secondary" && "bg-surface-raised text-text-primary hover:bg-border",
				variant === "ghost" &&
					"text-text-secondary hover:bg-surface-raised hover:text-text-primary",
				variant === "teal" && "bg-accent-teal/10 text-accent-teal hover:bg-accent-teal/20",
				variant === "purple" && "bg-accent-purple/10 text-accent-purple hover:bg-accent-purple/20",
				variant === "ghost-danger" &&
					"border border-white/[0.08] bg-white/[0.06] text-text-secondary hover:text-accent-red",
				variant === "outline" &&
					"border border-white/[0.08] bg-white/[0.06] text-text-primary hover:bg-white/10",
				size === "sm" && "h-8 gap-1.5 px-3 text-[13px]",
				size === "md" && "h-10 gap-2 px-4 text-[13px]",
				size === "lg" && "h-12 gap-2 px-6 text-sm",
				className,
			)}
			{...props}
		/>
	);
}
