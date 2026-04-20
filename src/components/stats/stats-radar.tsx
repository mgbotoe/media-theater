"use client";

import { useMemo, useRef } from "react";
import { AnimateIn } from "@/components/ui/animate-in";
import { useInView } from "@/lib/hooks/use-in-view";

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

/** a/an article selection — fixes "A adventurous" grammar bug flagged in critique. */
function article(word: string): string {
	return /^[aeiou]/i.test(word) ? "an" : "a";
}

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

	if (top[1] < 30) return "Just getting started — keep watching.";
	if (top[1] - second[1] > 30) return `Strongly ${labels[top[0]]} — that's your signature.`;
	const a = labels[top[0]];
	const b = labels[second[0]];
	return `${article(a).replace(/^./, (c) => c.toUpperCase())} ${a}, ${b} viewer.`;
}

const SIZE = 280;
const CENTER = SIZE / 2;
const RADIUS = 110;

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

/**
 * Viewer DNA radar. Per critique #4:
 * - Kills the duplicate bar chart (radar carries the "shape of a viewer"
 *   framing; bars were saying the same thing twice).
 * - Fixes the "A adventurous" article grammar bug.
 * - Default accent uses --brand (canonical brand ember token).
 */
export function StatsRadar({ profile, accent = "var(--brand)" }: StatsRadarProps) {
	const ref = useRef<HTMLDivElement>(null);
	const visible = useInView(ref, { threshold: 0.3 });
	const { personality, values, avg } = useMemo(() => {
		const vals = AXES.map((a) => profile[a.key]);
		return {
			personality: getPersonality(profile),
			values: vals,
			avg: Math.round(vals.reduce((a, b) => a + b, 0) / vals.length),
		};
	}, [profile]);

	return (
		<AnimateIn>
			<section className="mx-auto max-w-[1400px] px-4 pt-16 md:px-12 md:pt-24">
				{/* Editorial section head */}
				<div className="mb-10 border-b border-rule pb-6">
					<div className="mb-2 font-mono text-[11px] tracking-[0.2em] text-ink-faint uppercase">
						Viewer DNA
					</div>
					<h2 className="font-serif text-3xl font-medium leading-[1.1] tracking-[-0.015em] text-ink md:text-5xl">
						{personality}
					</h2>
					<p className="mt-3 font-mono text-[11px] tracking-[0.16em] text-ink-dim uppercase">
						Overall · {avg}/100
					</p>
				</div>

				<div ref={ref} className="flex flex-col items-center gap-10 md:flex-row md:gap-20">
					{/* Radar SVG — the shape of a viewer */}
					<div className="relative flex-shrink-0">
						<svg
							viewBox={`0 0 ${SIZE} ${SIZE}`}
							className="h-[280px] w-[280px] md:h-[340px] md:w-[340px]"
							aria-label="Taste profile radar chart"
						>
							<title>Viewer DNA radar chart</title>
							{/* Grid lines — 3 concentric pentagons */}
							{[0.33, 0.66, 1].map((f) => (
								<polygon
									key={f}
									points={buildGridPolygon(f)}
									fill="none"
									stroke="var(--rule)"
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
										stroke="var(--rule-2)"
										strokeWidth="1"
									/>
								);
							})}

							{/* Data polygon */}
							<polygon
								points={visible ? buildPolygonPoints(values) : buildPolygonPoints([0, 0, 0, 0, 0])}
								fill={`color-mix(in oklch, ${accent} 18%, transparent)`}
								stroke={accent}
								strokeWidth="1.5"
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
										r="3.5"
										fill={accent}
										style={{
											transition: "all 0.8s cubic-bezier(0.34, 1.56, 0.64, 1)",
										}}
									/>
								);
							})}
						</svg>

						{/* Axis labels positioned outside the pentagon — mono, editorial */}
						{AXES.map((axis, i) => {
							const [x, y] = polarToXY(i * (360 / 5), RADIUS + 36);
							return (
								<div
									key={axis.key}
									className="absolute font-mono text-[10px] tracking-[0.18em] text-ink-dim uppercase"
									style={{
										left: `${(x / SIZE) * 100}%`,
										top: `${(y / SIZE) * 100}%`,
										transform: "translate(-50%, -50%)",
										whiteSpace: "nowrap",
									}}
								>
									<span className="text-brand-ink tabular-nums">
										{String(i + 1).padStart(2, "0")}
									</span>{" "}
									{axis.label}
								</div>
							);
						})}
					</div>

					{/* Right column — top axes as editorial mono list (not bars) */}
					<div className="flex-1 space-y-4">
						<div className="font-mono text-[10px] tracking-[0.2em] text-ink-faint uppercase">
							Signal strength
						</div>
						{[...AXES]
							.map((a) => ({ ...a, value: profile[a.key] }))
							.sort((x, y) => y.value - x.value)
							.map((axis, i) => (
								<div
									key={axis.key}
									className="flex items-baseline justify-between gap-6 border-b border-rule-2 pb-3"
								>
									<div className="flex items-baseline gap-4">
										<span className="font-mono text-[10px] tracking-[0.18em] text-ink-faint tabular-nums uppercase">
											{String(i + 1).padStart(2, "0")}
										</span>
										<span className="font-serif text-xl font-medium tracking-[-0.01em] text-ink md:text-2xl">
											{axis.label}
										</span>
									</div>
									<span className="font-serif text-3xl font-medium text-brand-ink tabular-nums md:text-4xl">
										{axis.value}
									</span>
								</div>
							))}
					</div>
				</div>
			</section>
		</AnimateIn>
	);
}
