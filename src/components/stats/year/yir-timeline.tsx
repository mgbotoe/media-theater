"use client";

import { useEffect, useRef, useState } from "react";

import { AnimateIn } from "@/components/ui/animate-in";

interface YirTimelineProps {
	monthCounts: number[];
	monthNames: string[];
	peakMonth: string;
	accent: string;
}

export function YirTimeline({ monthCounts, monthNames, peakMonth, accent }: YirTimelineProps) {
	const max = Math.max(...monthCounts, 1);
	const [hoveredMonth, setHoveredMonth] = useState<number | null>(null);
	const chartRef = useRef<HTMLDivElement>(null);
	const [visible, setVisible] = useState(false);

	useEffect(() => {
		const el = chartRef.current;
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
		<AnimateIn>
			<section className="mx-auto max-w-[1400px] px-4 pt-10 md:pt-16 md:px-12">
				<p className="text-[11px] font-semibold uppercase tracking-[2px]" style={{ color: accent }}>
					Month by Month
				</p>
				<h2 className="mt-2 font-heading text-3xl font-bold text-text-primary">
					{peakMonth} was your peak
				</h2>

				{/* Hover info */}
				{hoveredMonth !== null && (
					<p className="mt-2 text-sm text-text-secondary">
						<span className="font-bold" style={{ color: accent }}>
							{monthNames[hoveredMonth]}
						</span>
						{" · "}
						{monthCounts[hoveredMonth]} {monthCounts[hoveredMonth] === 1 ? "title" : "titles"}
						{monthCounts[hoveredMonth] === max && monthCounts[hoveredMonth] > 0 && (
							<span className="ml-1.5 text-xs text-text-muted">— your biggest month</span>
						)}
					</p>
				)}

				<div ref={chartRef} className="mt-4 flex gap-1.5 md:gap-2" style={{ height: 220 }}>
					{monthCounts.map((count, i) => {
						const barHeight = Math.max((count / max) * 100, 4);
						const intensity = count > 0 ? 0.2 + (count / max) * 0.8 : 0.06;
						const isHovered = i === hoveredMonth;
						return (
							<button
								type="button"
								key={monthNames[i]}
								className="relative flex-1 cursor-pointer"
								style={{ height: "100%" }}
								onMouseEnter={() => setHoveredMonth(i)}
								onMouseLeave={() => setHoveredMonth(null)}
							>
								{/* Count label */}
								<span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[10px] font-bold text-text-muted">
									{count || ""}
								</span>
								{/* Bar */}
								<div
									className="absolute bottom-5 left-0 right-0 rounded-t transition-all duration-500"
									style={{
										height: visible ? `${barHeight}%` : "0%",
										background: accent,
										opacity: isHovered ? 1 : intensity,
										transform: isHovered ? "scaleX(1.15)" : "scaleX(1)",
										transitionDelay: visible ? `${i * 60}ms` : "0ms",
									}}
								/>
								{/* Month label */}
								<span
									className="absolute bottom-0 left-1/2 -translate-x-1/2 text-[10px] transition-colors"
									style={{ color: isHovered ? accent : undefined }}
								>
									{monthNames[i]}
								</span>
							</button>
						);
					})}
				</div>
			</section>
		</AnimateIn>
	);
}
