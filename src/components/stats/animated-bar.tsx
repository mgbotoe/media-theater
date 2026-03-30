"use client";

import { useEffect, useRef, useState } from "react";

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
	const [visible, setVisible] = useState(false);

	useEffect(() => {
		const el = ref.current;
		if (!el) return;

		if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
			setVisible(true);
			return;
		}

		const observer = new IntersectionObserver(
			([entry]) => {
				if (entry.isIntersecting) {
					setVisible(true);
					observer.unobserve(el);
				}
			},
			{ threshold: 0.2 },
		);

		observer.observe(el);
		return () => observer.disconnect();
	}, []);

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

/** Gradient divider between stat page sections */
export function ActDivider({
	color = "var(--accent-purple)",
	label,
}: {
	color?: string;
	label?: string;
}) {
	return (
		<div className="mx-auto my-16 flex max-w-[500px] flex-col items-center gap-3">
			<div
				className="h-px w-full"
				style={{
					background: `linear-gradient(90deg, transparent, ${color} 30%, ${color} 70%, transparent)`,
					opacity: 0.3,
				}}
			/>
			{label && (
				<p
					className="text-[10px] font-semibold uppercase tracking-[3px]"
					style={{ color, opacity: 0.4 }}
				>
					{label}
				</p>
			)}
		</div>
	);
}
