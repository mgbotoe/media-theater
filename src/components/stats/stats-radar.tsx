"use client";

import { useEffect, useRef, useState } from "react";
import { AnimateIn } from "@/components/ui/animate-in";
import { SectionLabel } from "./shared";

export interface TasteProfile {
	explorer: number;
	critic: number;
	deepCut: number;
	marathon: number;
	timeTraveler: number;
}

interface StatsRadarProps {
	profile: TasteProfile;
	accent?: string;
}

const AXES: { key: keyof TasteProfile; label: string }[] = [
	{ key: "explorer", label: "Explorer" },
	{ key: "critic", label: "Critic" },
	{ key: "deepCut", label: "Deep Cut" },
	{ key: "marathon", label: "Marathon" },
	{ key: "timeTraveler", label: "Time Traveler" },
];

/** Get a one-liner personality from the profile shape */
function getPersonality(profile: TasteProfile): string {
	const entries = Object.entries(profile) as [keyof TasteProfile, number][];
	const sorted = entries.sort((a, b) => b[1] - a[1]);
	const [top, second] = sorted;

	const labels: Record<keyof TasteProfile, string> = {
		explorer: "adventurous",
		critic: "picky",
		deepCut: "indie-loving",
		marathon: "binge-ready",
		timeTraveler: "nostalgic",
	};

	if (top[1] < 30) return "Just getting started — keep watching!";
	if (top[1] - second[1] > 30) return `Strongly ${labels[top[0]]} — that's your signature.`;
	return `A ${labels[top[0]]}, ${labels[second[0]]} viewer.`;
}

const SIZE = 240;
const CENTER = SIZE / 2;
const RADIUS = 95;

/** Convert polar to cartesian. Angle 0 = top (12 o'clock). */
function polarToXY(angleDeg: number, r: number): [number, number] {
	const rad = ((angleDeg - 90) * Math.PI) / 180;
	return [CENTER + r * Math.cos(rad), CENTER + r * Math.sin(rad)];
}

function buildPolygonPoints(values: number[]): string {
	const step = 360 / values.length;
	return values
		.map((v, i) => {
			const r = (v / 100) * RADIUS;
			const [x, y] = polarToXY(i * step, r);
			return `${x},${y}`;
		})
		.join(" ");
}

function buildGridPolygon(fraction: number): string {
	const r = RADIUS * fraction;
	const step = 360 / 5;
	return Array.from({ length: 5 }, (_, i) => {
		const [x, y] = polarToXY(i * step, r);
		return `${x},${y}`;
	}).join(" ");
}

export function StatsRadar({ profile, accent = "var(--accent-purple)" }: StatsRadarProps) {
	const ref = useRef<HTMLDivElement>(null);
	const [visible, setVisible] = useState(false);
	const personality = getPersonality(profile);
	const values = AXES.map((a) => profile[a.key]);
	const avg = Math.round(values.reduce((a, b) => a + b, 0) / values.length);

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
			{ threshold: 0.3 },
		);
		observer.observe(el);
		return () => observer.disconnect();
	}, []);

	return (
		<AnimateIn>
			<section className="mx-auto max-w-[1400px] px-4 pt-10 md:pt-16 md:px-12">
				<SectionLabel label="Your Viewer DNA" color={accent} />
				<h2 className="mt-2 font-heading text-3xl font-bold text-text-primary md:text-4xl">
					{personality}
				</h2>

				<div ref={ref} className="mt-8 flex flex-col items-center gap-8 md:flex-row md:gap-16">
					{/* Radar SVG */}
					<div className="relative flex-shrink-0">
						<svg
							viewBox={`0 0 ${SIZE} ${SIZE}`}
							className="h-[240px] w-[240px] md:h-[280px] md:w-[280px]"
							aria-label="Taste profile radar chart"
						>
							<title>Viewer DNA radar chart</title>
							{/* Grid lines — 3 concentric pentagons */}
							{[0.33, 0.66, 1].map((f) => (
								<polygon
									key={f}
									points={buildGridPolygon(f)}
									fill="none"
									stroke="rgba(255,255,255,0.08)"
									strokeWidth="1"
								/>
							))}

							{/* Axis lines from center to each vertex */}
							{AXES.map((_, i) => {
								const [x, y] = polarToXY(i * (360 / 5), RADIUS);
								return (
									<line
										key={i}
										x1={CENTER}
										y1={CENTER}
										x2={x}
										y2={y}
										stroke="rgba(255,255,255,0.06)"
										strokeWidth="1"
									/>
								);
							})}

							{/* Data polygon */}
							<polygon
								points={visible ? buildPolygonPoints(values) : buildPolygonPoints([0, 0, 0, 0, 0])}
								fill={`color-mix(in srgb, ${accent} 20%, transparent)`}
								stroke={accent}
								strokeWidth="2"
								style={{
									transition: "all 0.8s cubic-bezier(0.34, 1.56, 0.64, 1)",
								}}
							/>

							{/* Vertex dots */}
							{AXES.map((_, i) => {
								const r = visible ? (values[i] / 100) * RADIUS : 0;
								const [x, y] = polarToXY(i * (360 / 5), r);
								return (
									<circle
										key={i}
										cx={x}
										cy={y}
										r="4"
										fill={accent}
										style={{
											transition: "all 0.8s cubic-bezier(0.34, 1.56, 0.64, 1)",
										}}
									/>
								);
							})}
						</svg>

						{/* Axis labels positioned outside the pentagon */}
						{AXES.map((axis, i) => {
							const [x, y] = polarToXY(i * (360 / 5), RADIUS + 28);
							return (
								<span
									key={axis.key}
									className="absolute text-[11px] font-semibold text-text-secondary"
									style={{
										left: `${(x / SIZE) * 100}%`,
										top: `${(y / SIZE) * 100}%`,
										transform: "translate(-50%, -50%)",
									}}
								>
									{axis.label}
								</span>
							);
						})}
					</div>

					{/* Score breakdown */}
					<div className="flex-1 space-y-3">
						{AXES.map((axis) => {
							const value = profile[axis.key];
							return (
								<div key={axis.key} className="flex items-center gap-3">
									<span className="w-28 text-right text-sm font-medium text-text-secondary">
										{axis.label}
									</span>
									<div className="h-2 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
										<div
											className="h-full rounded-full transition-all duration-700"
											style={{
												width: visible ? `${Math.max(value, 3)}%` : "0%",
												background: accent,
											}}
										/>
									</div>
									<span className="w-8 text-right text-sm font-bold" style={{ color: accent }}>
										{value}
									</span>
								</div>
							);
						})}
						<p className="pt-2 text-xs text-text-muted">Overall score: {avg}/100</p>
					</div>
				</div>
			</section>
		</AnimateIn>
	);
}
