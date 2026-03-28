import { cn } from "@/lib/utils";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
	variant?: "primary" | "secondary" | "ghost";
	size?: "sm" | "md" | "lg";
}

export function Button({ className, variant = "primary", size = "md", ...props }: ButtonProps) {
	return (
		<button
			type="button"
			className={cn(
				"inline-flex items-center justify-center rounded-lg font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-purple disabled:pointer-events-none disabled:opacity-50",
				variant === "primary" && "bg-accent-red text-white hover:bg-accent-red/90",
				variant === "secondary" && "bg-surface-raised text-text-primary hover:bg-border",
				variant === "ghost" &&
					"text-text-secondary hover:bg-surface-raised hover:text-text-primary",
				size === "sm" && "h-8 gap-1.5 px-3 text-sm",
				size === "md" && "h-10 gap-2 px-4 text-sm",
				size === "lg" && "h-12 gap-2 px-6 text-base",
				className,
			)}
			{...props}
		/>
	);
}
