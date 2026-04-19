import Image from "next/image";

import { AnimatedCounter } from "@/components/ui/animated-counter";

interface StatsHeroProps {
	totalHours: number;
	totalDays: number;
	totalEntries: number;
	totalMovies: number;
	totalTv: number;
	maxStreak: number;
	heroBg: string | null;
}

/**
 * Editorial stats hero — "a count of hours" not a dashboard.
 * Per critique #3 (Stats Hero):
 * - Retires the purple eyebrow (sixth accent).
 * - One hero number (total hours), subordinate numbers as quiet mono text.
 * - Kills the 3 redundant metric pills.
 * - Composed negative space (rule, eyebrow, date tag) instead of unmotivated sky.
 * - Backdrop heavily desaturated + ember-tinted mosaic-y treatment instead of
 *   a single cartoon frame fighting the copy's tone.
 */
export function StatsHero({
	totalHours,
	totalDays,
	totalEntries,
	totalMovies,
	totalTv,
	maxStreak,
	heroBg,
}: StatsHeroProps) {
	const asOf = new Date()
		.toLocaleDateString("en-US", {
			year: "numeric",
			month: "short",
			day: "2-digit",
		})
		.toUpperCase();

	return (
		<section className="group/hero relative flex min-h-[70vh] items-center overflow-hidden md:min-h-[85vh]">
			{heroBg && (
				<Image
					src={`https://image.tmdb.org/t/p/original${heroBg}`}
					alt=""
					fill
					sizes="100vw"
					className="object-cover brightness-[0.12] saturate-[0.3] transition-transform duration-[10s] ease-out group-hover/hero:scale-[1.03]"
					priority
				/>
			)}

			{/* Dark scrim + ember radial vignette for tone */}
			<div className="absolute inset-0 bg-[var(--cinema-overlay-heavy)]" />
			<div
				className="absolute inset-0"
				style={{
					background: [
						"radial-gradient(ellipse at 30% 80%, color-mix(in oklch, var(--brand) 22%, transparent) 0%, transparent 55%)",
						"linear-gradient(to bottom, transparent 60%, var(--background) 100%)",
					].join(", "),
				}}
			/>

			<div className="relative z-10 w-full px-6 md:px-14">
				<div className="max-w-[900px]">
					{/* Eyebrow — editorial mono */}
					<div className="mb-6 flex items-center gap-3 font-mono text-[11px] tracking-[0.2em] text-ink-dim uppercase">
						<span className="text-brand-ink">/04/</span>
						<span>A count of hours</span>
						<span className="h-px w-10 bg-rule" />
						<span className="text-ink-faint">AS OF · {asOf}</span>
					</div>

					{/* Lead-in phrase */}
					<p className="font-serif text-2xl leading-[1.2] italic text-ink-2 md:text-3xl">
						You spent
					</p>

					{/* The hero number */}
					<h1 className="mt-1 font-serif text-7xl font-medium leading-[0.88] tracking-[-0.03em] text-brand-ink tabular-nums sm:text-8xl md:text-[160px]">
						<AnimatedCounter value={totalHours} />
					</h1>

					{/* After-phrase */}
					<p className="mt-1 font-serif text-3xl leading-[1.1] italic text-ink-2 md:text-5xl">
						hours in other worlds.
					</p>

					{/* Subordinate numbers as quiet mono text — not pills */}
					<div className="mt-10 flex flex-wrap gap-x-6 gap-y-2 font-mono text-[11px] tracking-[0.16em] text-ink-dim uppercase">
						<span>
							That&apos;s{" "}
							<span className="text-ink">
								<AnimatedCounter value={totalDays} delay={100} /> full days
							</span>
						</span>
						<span className="text-ink-whisper">·</span>
						<span>
							<span className="text-ink">
								<AnimatedCounter value={totalEntries} delay={200} /> plays
							</span>
						</span>
						<span className="text-ink-whisper">·</span>
						<span>
							<span className="text-ink">
								<AnimatedCounter value={totalMovies} delay={300} />
							</span>{" "}
							movies
						</span>
						<span className="text-ink-whisper">·</span>
						<span>
							<span className="text-ink">
								<AnimatedCounter value={totalTv} delay={400} />
							</span>{" "}
							episodes
						</span>
						<span className="text-ink-whisper">·</span>
						<span>
							longest streak ·{" "}
							<span className="text-brand-ink">
								<AnimatedCounter value={maxStreak} delay={500} /> days
							</span>
						</span>
					</div>
				</div>
			</div>
		</section>
	);
}
