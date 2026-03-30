import { ChevronLeft, ChevronRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { AnimatedCounter } from "@/components/ui/animated-counter";
import { tmdbBackdropUrl } from "@/lib/constants";

interface YirHeroProps {
	year: number;
	accent: string;
	glow: string;
	totalPlays: number;
	totalHours: number;
	uniqueTitles: number;
	backdropPath: string | null;
}

export function YirHero({
	year,
	accent,
	glow,
	totalPlays,
	totalHours,
	uniqueTitles,
	backdropPath,
}: YirHeroProps) {
	return (
		<section className="group/hero relative flex min-h-[90vh] items-center justify-center overflow-hidden">
			<div
				className="pointer-events-none absolute inset-0"
				style={{
					background: `radial-gradient(ellipse at 50% 60%, ${glow}, transparent 55%)`,
				}}
			/>
			{backdropPath && (
				<Image
					src={tmdbBackdropUrl(backdropPath, "original")!}
					alt=""
					fill
					sizes="100vw"
					className="object-cover opacity-[0.15] brightness-[0.4] blur-[2px] transition-transform duration-[10s] ease-out group-hover/hero:scale-[1.03]"
				/>
			)}
			<div className="relative z-10 px-4 text-center">
				<div
					className="mb-6 flex items-center justify-center gap-4"
					style={{ animation: "fadeIn 0.5s ease-out both" }}
				>
					<Link
						href={`/stats/year/${year - 1}`}
						className="flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.08] text-text-muted hover:text-text-primary"
					>
						<ChevronLeft className="h-4 w-4" />
					</Link>
					<Link
						href={`/stats/year/${year + 1}`}
						className="flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.08] text-text-muted hover:text-text-primary"
					>
						<ChevronRight className="h-4 w-4" />
					</Link>
				</div>
				<p
					className="text-[13px] font-semibold uppercase tracking-[3px]"
					style={{ color: accent, animation: "fadeUp 0.6s ease-out 0.1s both" }}
				>
					Year in Review
				</p>
				<h1
					className="mt-3 font-heading text-8xl font-bold text-text-primary md:text-[10rem]"
					style={{ animation: "fadeUp 0.8s ease-out 0.2s both" }}
				>
					{year}
				</h1>
				<p
					className="mt-4 text-lg text-text-secondary"
					style={{ animation: "fadeUp 0.6s ease-out 0.4s both" }}
				>
					<strong className="text-text-primary">
						<AnimatedCounter value={totalPlays} />
					</strong>{" "}
					titles ·{" "}
					<strong className="text-text-primary">
						<AnimatedCounter value={totalHours} delay={100} />
					</strong>{" "}
					hours ·{" "}
					<strong className="text-text-primary">
						<AnimatedCounter value={uniqueTitles} delay={200} />
					</strong>{" "}
					unique
				</p>
			</div>
		</section>
	);
}
