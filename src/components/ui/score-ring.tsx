import { cn, getScoreTier, type ScoreTier } from "@/lib/utils";

interface ScoreRingProps {
	score: number;
	size?: "sm" | "md" | "lg";
	className?: string;
}

const TIER_STYLES: Record<ScoreTier, { stroke: string; text: string; bg: string; glow: string }> = {
	great: {
		stroke: "stroke-rating-great",
		text: "text-rating-great",
		bg: "bg-rating-great/10",
		glow: "shadow-[0_0_14px_var(--rating-great)]",
	},
	good: {
		stroke: "stroke-rating-good",
		text: "text-rating-good",
		bg: "bg-rating-good/10",
		glow: "shadow-[0_0_14px_var(--rating-good)]",
	},
	meh: {
		stroke: "stroke-rating-meh",
		text: "text-rating-meh",
		bg: "bg-rating-meh/10",
		glow: "shadow-[0_0_14px_var(--rating-meh)]",
	},
	bad: {
		stroke: "stroke-rating-bad",
		text: "text-rating-bad",
		bg: "bg-rating-bad/10",
		glow: "shadow-[0_0_14px_var(--rating-bad)]",
	},
};

function getScoreColor(score: number) {
	return TIER_STYLES[getScoreTier(score)];
}

const SIZES = {
	sm: { box: 36, radius: 14, strokeWidth: 3, fontSize: "text-[10px]" },
	md: { box: 52, radius: 20, strokeWidth: 3.5, fontSize: "text-sm" },
	lg: { box: 68, radius: 27, strokeWidth: 4, fontSize: "text-lg" },
} as const;

export function ScoreRing({ score, size = "md", className }: ScoreRingProps) {
	const { box, radius, strokeWidth, fontSize } = SIZES[size];
	const circumference = 2 * Math.PI * radius;
	const progress = (score / 100) * circumference;
	const colors = getScoreColor(score);

	return (
		<div
			className={cn(
				"relative inline-flex items-center justify-center rounded-full",
				colors.bg,
				colors.glow,
				className,
			)}
			style={{ width: box, height: box }}
		>
			<svg
				width={box}
				height={box}
				viewBox={`0 0 ${box} ${box}`}
				className="absolute -rotate-90"
				aria-label={`Score: ${score} out of 100`}
				role="img"
			>
				<circle
					cx={box / 2}
					cy={box / 2}
					r={radius}
					fill="none"
					className="stroke-surface-raised"
					strokeWidth={strokeWidth}
				/>
				<circle
					cx={box / 2}
					cy={box / 2}
					r={radius}
					fill="none"
					className={colors.stroke}
					strokeWidth={strokeWidth}
					strokeDasharray={circumference}
					strokeDashoffset={circumference - progress}
					strokeLinecap="round"
				/>
			</svg>
			<span className={cn("relative font-bold", fontSize, colors.text)}>{score}</span>
		</div>
	);
}

/** Simple colored badge version (no ring) for compact use */
export function ScoreBadge({ score, className }: { score: number; className?: string }) {
	const colors = getScoreColor(score);

	return (
		<div
			className={cn(
				"flex h-7 min-w-7 items-center justify-center rounded-md px-1.5 text-xs font-bold backdrop-blur-sm",
				colors.bg.replace("/10", "/18"),
				colors.text,
				"border border-current/20",
				className,
			)}
		>
			{score}
		</div>
	);
}
