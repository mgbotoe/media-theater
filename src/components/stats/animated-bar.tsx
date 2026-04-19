"use client";

import { useRef } from "react";
import { useInView } from "@/lib/hooks/use-in-view";

interface AnimatedBarProps {
	/** Target width as percentage (0-100) */
	width: number;
	/** Bar color (CSS value) */
	color: string;
	/** Stagger delay in seconds */
	delay?: number;
	/** Bar height class (default h-7) */
	heightClass?: string;
	/** Content inside the bar */
	children?: React.ReactNode;
	/** Brighten bar on hover */
	brighten?: boolean;
}

/**
 * Bar that animates from 0% to target width when scrolled into view.
 * Respects prefers-reduced-motion.
 */
export function AnimatedBar({
	width,
	color,
	delay = 0,
	heightClass = "h-7",
	children,
	brighten,
}: AnimatedBarProps) {
	const ref = useRef<HTMLDivElement>(null);
	const visible = useInView(ref, { threshold: 0.2 });

	return (
		<div
			ref={ref}
			className={`flex items-center rounded-full px-3 text-xs font-bold text-white ${heightClass}`}
			style={{
				width: visible ? `${Math.max(width, 6)}%` : "0%",
				background: color,
				filter: brighten ? "brightness(1.3)" : undefined,
				transition: `width 0.8s cubic-bezier(0.34, 1.56, 0.64, 1) ${delay}s, filter 0.2s ease`,
			}}
		>
			{visible && children}
		</div>
	);
}

/**
 * Editorial act divider — centered mono label flanked by rule lines.
 * Used between YIR Acts ("Act I — Most Played" etc.).
 */
export function ActDivider({ color = "var(--brand)", label }: { color?: string; label?: string }) {
	void color; // legacy prop, visually neutralized — uses --brand via eyebrow text
	return (
		<div className="mx-auto my-20 flex max-w-[720px] items-center gap-6 px-6 md:my-24">
			<div className="h-px flex-1 bg-rule" />
			{label && (
				<p className="font-mono text-[11px] tracking-[0.28em] text-brand-ink uppercase">
					{label}
				</p>
			)}
			<div className="h-px flex-1 bg-rule" />
		</div>
	);
}
