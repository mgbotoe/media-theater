import Link from "next/link";

interface SectionHeaderProps {
	title: string;
	icon?: string;
	/** Legacy color enum — kept for back-compat; visually neutralized per ADR-001. */
	iconColor?: "red" | "teal" | "gold" | "purple";
	seeAllHref?: string;
	/** Optional color tint for title text (e.g. from user genre preferences) */
	genreTint?: string | null;
	/** Mono eyebrow label above the title (e.g. "AFTER-PROGRAM · 12 PICKS") */
	eyebrow?: string;
}

/**
 * Editorial section header — mono eyebrow + Fraunces title + ember "See all".
 * Replaces the old colored-chip-icon treatment per ADR-001.
 *
 * Legacy `iconColor` prop is accepted but ignored (no chip color); the inline
 * `icon` glyph renders in ink-dim. Cleanup of call sites is Phase 10.
 */
export function SectionHeader({
	title,
	icon,
	seeAllHref,
	genreTint,
	eyebrow,
}: SectionHeaderProps) {
	return (
		<div className="mb-6 flex items-end justify-between gap-4 border-b border-rule pb-4 md:mb-8 md:pb-5">
			<div>
				{eyebrow && (
					<div className="mb-2 font-mono text-[10px] tracking-[0.2em] text-ink-faint uppercase">
						{eyebrow}
					</div>
				)}
				<h2
					className="flex items-baseline gap-3 font-serif text-2xl font-medium leading-none tracking-[-0.015em] text-ink md:text-[32px]"
					style={genreTint ? { color: genreTint } : undefined}
				>
					{icon && <span className="text-[18px] text-ink-dim md:text-[22px]">{icon}</span>}
					{title}
				</h2>
			</div>
			{seeAllHref && (
				<Link
					href={seeAllHref}
					className="shrink-0 font-mono text-[10px] tracking-[0.2em] text-ink-dim uppercase transition-colors hover:text-brand-ink md:text-[11px]"
				>
					See all →
				</Link>
			)}
		</div>
	);
}
