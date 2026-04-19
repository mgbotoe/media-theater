import { cn } from "@/lib/utils";
import { Eyebrow } from "./eyebrow";

interface SectionHeadProps {
	/** Index (1..n) — rendered as large serif page-number left of the title. */
	num?: number;
	/** Mono eyebrow label above the title (optional). */
	eyebrow?: React.ReactNode;
	/** Roman (non-italic) portion of the title. */
	title: React.ReactNode;
	/** Italic portion of the title — rendered in italic Fraunces, ink color. */
	titleItalic?: React.ReactNode;
	/** Mono count chip on the right (e.g. "24 titles"). */
	count?: number | string;
	/** Mono "See all →" button on the right. */
	onSeeAll?: () => void;
	className?: string;
}

/**
 * Editorial section header — large Fraunces page-number, mono eyebrow,
 * serif title with italic emphasis. Per prototype (Shell.jsx `SectionHead`).
 * The type treatment that anchors every page.
 */
export function SectionHead({
	num,
	eyebrow,
	title,
	titleItalic,
	count,
	onSeeAll,
	className,
}: SectionHeadProps) {
	return (
		<div
			className={cn(
				"mb-8 grid grid-cols-[auto_1fr_auto] items-baseline gap-6 border-b border-rule pb-6",
				className,
			)}
		>
			{num !== undefined && (
				<div className="font-serif text-[72px] leading-[0.85] tracking-[-0.03em] text-ink-faint font-medium">
					{String(num).padStart(2, "0")}
				</div>
			)}
			<div className={num === undefined ? "col-span-2" : ""}>
				{eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
				<h2 className="mt-2 font-serif text-4xl font-medium leading-none tracking-[-0.02em] md:text-5xl">
					{title}{" "}
					{titleItalic && (
						<em className="font-serif not-italic">
							<span className="italic text-brand-ink">{titleItalic}</span>
						</em>
					)}
				</h2>
			</div>
			<div className="flex items-center gap-4">
				{count !== undefined && (
					<span className="font-mono text-[11px] tracking-[0.16em] text-ink-faint uppercase">
						{count} titles
					</span>
				)}
				{onSeeAll && (
					<button
						type="button"
						onClick={onSeeAll}
						className="cursor-pointer border-0 bg-transparent font-mono text-[11px] tracking-[0.2em] text-ink-dim uppercase transition-colors hover:text-brand-ink"
					>
						See all →
					</button>
				)}
			</div>
		</div>
	);
}
