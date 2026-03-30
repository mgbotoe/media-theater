import { Film, Flame, Tv } from "lucide-react";
import Image from "next/image";

import { AnimatedCounter } from "@/components/ui/animated-counter";
import { StatPill } from "./shared";

interface StatsHeroProps {
	totalHours: number;
	totalDays: number;
	totalEntries: number;
	totalMovies: number;
	totalTv: number;
	maxStreak: number;
	heroBg: string | null;
}

export function StatsHero({
	totalHours,
	totalDays,
	totalEntries,
	totalMovies,
	totalTv,
	maxStreak,
	heroBg,
}: StatsHeroProps) {
	return (
		<section className="group/hero relative flex min-h-[60vh] md:min-h-[80vh] items-center justify-center overflow-hidden">
			{heroBg && (
				<Image
					src={`https://image.tmdb.org/t/p/original${heroBg}`}
					alt=""
					fill
					sizes="100vw"
					className="object-cover brightness-[0.25] saturate-[1.3] transition-transform duration-[10s] ease-out group-hover/hero:scale-[1.03]"
					priority
				/>
			)}
			{/* Dark scrim for text legibility */}
			<div className="absolute inset-0 bg-[var(--cinema-overlay-medium)]" />
			<div
				className="absolute inset-0"
				style={{
					background: [
						"radial-gradient(ellipse at 30% 50%, var(--accent-purple-glow), transparent 50%)",
						"radial-gradient(ellipse at 70% 50%, var(--accent-teal-glow), transparent 50%)",
						"linear-gradient(to bottom, transparent 60%, var(--background) 100%)",
					].join(", "),
				}}
			/>

			<div className="relative z-10 px-4 text-center [text-shadow:0_2px_8px_rgba(0,0,0,0.5)]">
				<p
					className="mb-4 text-[13px] font-semibold uppercase tracking-[4px] text-accent-purple"
					style={{ animation: "fadeUp 0.6s ease-out both" }}
				>
					Your CineVault
				</p>
				<h1
					className="font-heading text-5xl font-bold leading-[1] text-text-primary sm:text-6xl md:text-8xl"
					style={{ animation: "fadeUp 0.8s ease-out 0.15s both" }}
				>
					<AnimatedCounter value={totalHours} />
				</h1>
				<p
					className="mt-2 text-xl text-text-secondary md:text-2xl"
					style={{ animation: "fadeUp 0.7s ease-out 0.3s both" }}
				>
					hours in other worlds
				</p>
				<p
					className="mt-1 text-sm text-text-secondary"
					style={{ animation: "fadeUp 0.5s ease-out 0.45s both" }}
				>
					<AnimatedCounter value={totalDays} delay={100} /> full days ·{" "}
					<AnimatedCounter value={totalEntries} delay={200} /> plays
				</p>
				<div
					className="mt-8 flex flex-wrap justify-center gap-3"
					style={{ animation: "fadeUp 0.5s ease-out 0.55s both" }}
				>
					<StatPill
						icon={<Film className="h-3.5 w-3.5" />}
						value={totalMovies}
						label="movies"
						color="gold"
						animateDelay={300}
					/>
					<StatPill
						icon={<Tv className="h-3.5 w-3.5" />}
						value={totalTv}
						label="episodes"
						color="teal"
						animateDelay={400}
					/>
					<StatPill
						icon={<Flame className="h-3.5 w-3.5" />}
						value={maxStreak}
						label="day streak"
						color="red"
						animateDelay={500}
					/>
				</div>
			</div>
		</section>
	);
}
