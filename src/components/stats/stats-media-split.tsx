"use client";

import { Film, Tv } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { AnimateIn } from "@/components/ui/animate-in";
import { AnimatedCounter } from "@/components/ui/animated-counter";
import { SectionLabel } from "./shared";

interface StatsMediaSplitProps {
	movieHours: number;
	tvHours: number;
	movieCount: number;
	tvCount: number;
	accent?: string;
}

export function StatsMediaSplit({
	movieHours,
	tvHours,
	movieCount,
	tvCount,
	accent,
}: StatsMediaSplitProps) {
	const barRef = useRef<HTMLDivElement>(null);
	const [visible, setVisible] = useState(false);

	useEffect(() => {
		const el = barRef.current;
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
			{ threshold: 0.3 },
		);
		observer.observe(el);
		return () => observer.disconnect();
	}, []);

	const totalHours = movieHours + tvHours;
	if (totalHours === 0) return null;

	const moviePercent = Math.round((movieHours / totalHours) * 100);
	const tvPercent = 100 - moviePercent;

	// Personality label
	const label =
		moviePercent > 70 ? "Film Purist" : tvPercent > 70 ? "Binge Watcher" : "Balanced Viewer";

	return (
		<AnimateIn>
			<section className="mx-auto max-w-[1400px] px-4 pt-10 md:pt-16 md:px-12">
				<SectionLabel label="The Balance" color={accent} />
				<h2 className="mt-2 font-heading text-3xl font-bold text-text-primary md:text-4xl">
					{label}
				</h2>

				{/* Animated split bar */}
				<div ref={barRef} className="mt-8 overflow-hidden rounded-full" style={{ height: 24 }}>
					<div className="flex h-full">
						<div
							className="flex items-center justify-center text-[10px] font-bold text-white"
							style={{
								width: visible ? `${moviePercent}%` : "0%",
								background: "var(--accent-gold)",
								minWidth: visible && moviePercent > 0 ? "40px" : "0",
								transition: "width 0.8s cubic-bezier(0.34, 1.56, 0.64, 1)",
							}}
						>
							{visible && moviePercent > 10 ? `${moviePercent}%` : ""}
						</div>
						<div
							className="flex items-center justify-center text-[10px] font-bold text-white"
							style={{
								width: visible ? `${tvPercent}%` : "0%",
								background: "var(--accent-teal)",
								minWidth: visible && tvPercent > 0 ? "40px" : "0",
								transition: "width 0.8s cubic-bezier(0.34, 1.56, 0.64, 1) 0.15s",
							}}
						>
							{visible && tvPercent > 10 ? `${tvPercent}%` : ""}
						</div>
					</div>
				</div>

				{/* Stats below */}
				<div className="mt-6 grid grid-cols-2 gap-4">
					<div className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-5 transition-all duration-300 hover:bg-white/[0.06] hover:border-accent-gold/20">
						<div className="flex items-center gap-2 text-accent-gold">
							<Film className="h-4 w-4" />
							<span className="text-xs font-semibold uppercase tracking-wide">Movies</span>
						</div>
						<p className="mt-2 font-heading text-2xl font-bold text-text-primary">
							<AnimatedCounter value={movieHours} /> hrs
						</p>
						<p className="text-sm text-text-muted">{movieCount} plays</p>
					</div>
					<div className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-5 transition-all duration-300 hover:bg-white/[0.06] hover:border-accent-teal/20">
						<div className="flex items-center gap-2 text-accent-teal">
							<Tv className="h-4 w-4" />
							<span className="text-xs font-semibold uppercase tracking-wide">TV</span>
						</div>
						<p className="mt-2 font-heading text-2xl font-bold text-text-primary">
							<AnimatedCounter value={tvHours} /> hrs
						</p>
						<p className="text-sm text-text-muted">{tvCount} plays</p>
					</div>
				</div>
			</section>
		</AnimateIn>
	);
}
