"use client";

import { useEffect, useRef, useState } from "react";
import { RATING_SOURCES } from "@/lib/constants";
import { cn, formatRating } from "@/lib/utils";
import type { Rating } from "@/types/media";

/** Brand colors for each rating source */
const SOURCE_COLORS: Record<string, string> = {
	imdb: "#f5c518",
	tomatoes: "#fa320a",
	metacritic: "#ffcc34",
	letterboxd: "#00e054",
	trakt: "#ed1c24",
	tmdb: "#01d277",
	rogerebert: "#f5c518",
	myanimelist: "#2e51a2",
};

/** RT indicator based on critics score */
function getRtIndicator(value: number): { icon: string; color: string } {
	if (value >= 60) return { icon: "🍅", color: "#fa320a" };
	return { icon: "🤢", color: "#6c9b2a" };
}

/** Metacritic color based on score */
function getMcColor(value: number): string {
	if (value >= 75) return "#6c3";
	if (value >= 50) return "#fc3";
	return "#f00";
}

interface RatingPillsProps {
	ratings: Rating[];
	/** "compact" = inline pills (hero, cards), "detail" = larger cards (title page) */
	variant?: "compact" | "detail";
	/** Which sources to show (defaults to imdb, tomatoes, metacritic) */
	sources?: string[];
	className?: string;
}

/**
 * Universal color-coded rating pills with visual indicators.
 * RT: fresh tomato / rotten splat
 * MC: green / yellow / red by score
 * IMDb: gold star
 * Letterboxd: green star
 */
export function RatingPills({
	ratings,
	variant = "compact",
	sources = ["imdb", "tomatoes", "metacritic"],
	className,
}: RatingPillsProps) {
	const containerRef = useRef<HTMLDivElement>(null);
	const [staggerVisible, setStaggerVisible] = useState(false);

	useEffect(() => {
		if (variant !== "detail") return;
		const el = containerRef.current;
		if (!el) return;

		if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
			setStaggerVisible(true);
			return;
		}

		const observer = new IntersectionObserver(
			([entry]) => {
				if (entry.isIntersecting) {
					setStaggerVisible(true);
					observer.unobserve(el);
				}
			},
			{ threshold: 0.1 },
		);
		observer.observe(el);
		return () => observer.disconnect();
	}, [variant]);

	const filtered = ratings.filter(
		(r) => sources.includes(r.source) && r.value !== null && r.value !== undefined && r.value > 0,
	);

	if (filtered.length === 0) return null;

	return (
		<div
			ref={containerRef}
			className={cn(
				"flex flex-wrap items-center",
				variant === "detail" ? "gap-2.5" : "gap-2",
				className,
			)}
		>
			{filtered.map((rating, i) => {
				const source = RATING_SOURCES[rating.source];
				if (!source) return null;

				const value = rating.value!;
				const displayValue = formatRating(value, source.maxValue);

				// Source-specific visual cues
				let icon = "";
				let pillColor = SOURCE_COLORS[rating.source] ?? "#888";

				if (rating.source === "tomatoes") {
					const rt = getRtIndicator(value);
					icon = rt.icon;
					pillColor = rt.color;
				} else if (rating.source === "metacritic") {
					pillColor = getMcColor(value);
				} else if (rating.source === "imdb") {
					icon = "⭐";
				} else if (rating.source === "letterboxd") {
					icon = "★";
				} else if (rating.source === "trakt") {
					icon = "🎬";
				}

				if (variant === "detail") {
					return (
						<div
							key={rating.source}
							className="flex h-[48px] min-w-[72px] flex-col items-center justify-center rounded-xl border px-3 transition-all duration-200 hover:-translate-y-0.5 sm:h-[60px] sm:min-w-[90px] sm:px-4"
							style={{
								borderColor: `${pillColor}25`,
								backgroundColor: `${pillColor}0a`,
								opacity: staggerVisible ? 1 : 0,
								transform: staggerVisible ? "translateY(0)" : "translateY(8px)",
								transitionProperty: "opacity, transform, border-color, background-color",
								transitionDuration: "0.4s, 0.4s, 0.2s, 0.2s",
								transitionTimingFunction: "ease-out",
								transitionDelay: staggerVisible ? `${i * 80}ms, ${i * 80}ms, 0ms, 0ms` : "0ms",
							}}
						>
							<div className="flex items-center gap-1.5">
								{icon && <span className="text-sm leading-none">{icon}</span>}
								<span
									className="font-heading text-lg font-bold leading-none"
									style={{ color: pillColor }}
								>
									{displayValue}
								</span>
							</div>
							<span
								className="mt-1 text-[10px] font-semibold uppercase tracking-[0.5px]"
								style={{ color: `${pillColor}99` }}
							>
								{source.label}
							</span>
						</div>
					);
				}

				return (
					<div
						key={rating.source}
						className="flex items-center gap-1 rounded-md border px-2.5 py-1"
						style={{
							borderColor: `${pillColor}33`,
							backgroundColor: `${pillColor}15`,
						}}
					>
						{icon && <span className="text-[11px] leading-none">{icon}</span>}
						<span className="text-[11px] font-bold" style={{ color: pillColor }}>
							{source.label === "Rotten Tomatoes" ? "RT" : source.label}
						</span>
						<span className="text-[12px] font-semibold text-white">{displayValue}</span>
					</div>
				);
			})}
		</div>
	);
}

// Keep old export name for backwards compatibility
export const RatingBadge = RatingPills;
