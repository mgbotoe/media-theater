import Link from "next/link";

const CHIP_COLORS = {
	red: "bg-[rgba(255,77,90,0.12)] text-accent-red",
	teal: "bg-[rgba(52,209,191,0.12)] text-accent-teal",
	gold: "bg-[rgba(224,146,46,0.12)] text-accent-gold",
	purple: "bg-[rgba(168,85,247,0.12)] text-accent-purple",
} as const;

interface SectionHeaderProps {
	title: string;
	icon?: string;
	iconColor?: keyof typeof CHIP_COLORS;
	seeAllHref?: string;
	/** Optional RGBA color string to tint the title text (e.g. from user genre preferences) */
	genreTint?: string | null;
}

export function SectionHeader({
	title,
	icon,
	iconColor = "red",
	seeAllHref,
	genreTint,
}: SectionHeaderProps) {
	return (
		<div className="mb-4 flex items-center justify-between px-0.5 md:mb-[22px]">
			<h2
				className="flex items-center gap-2 font-heading text-lg font-semibold text-text-primary md:gap-2.5 md:text-[21px]"
				style={genreTint ? { color: genreTint } : undefined}
			>
				{icon && (
					<span
						className={`inline-flex h-[22px] w-[22px] items-center justify-center rounded-md text-[11px] ${CHIP_COLORS[iconColor]}`}
					>
						{icon}
					</span>
				)}
				{title}
			</h2>
			{seeAllHref && (
				<Link
					href={seeAllHref}
					className="flex items-center gap-1 text-[13px] font-medium text-text-muted transition-colors duration-200 hover:text-accent-red"
				>
					See all →
				</Link>
			)}
		</div>
	);
}
