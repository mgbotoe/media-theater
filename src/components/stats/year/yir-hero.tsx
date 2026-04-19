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

/**
 * YIR opening slide — the "Spotify Wrapped" moment.
 * Per critique #5 critical: treated as the first slide in a slide-deck
 * composition, not a LaTeX title page.
 * - Ghosted ember-tinted backdrop (no bright grade fighting the rueful year copy).
 * - "YOUR YEAR IN FILM" editorial eyebrow in brand-ink.
 * - Year as giant Fraunces display serif, italic "a private reel." below.
 * - Prev/next rendered as a proper year strip with labels (not tiny chevrons).
 */
export function YirHero({
	year,
	glow,
	totalPlays,
	totalHours,
	uniqueTitles,
	backdropPath,
}: YirHeroProps) {
	return (
		<section className="group/hero relative flex min-h-[92vh] items-center overflow-hidden">
			{backdropPath && (
				<Image
					src={tmdbBackdropUrl(backdropPath, "original")!}
					alt=""
					fill
					sizes="100vw"
					className="object-cover opacity-[0.15] brightness-[0.3] saturate-[0.4] blur-[1px] transition-transform duration-[10s] ease-out group-hover/hero:scale-[1.03]"
				/>
			)}

			{/* Ember radial glow — carves center */}
			<div
				className="pointer-events-none absolute inset-0"
				style={{
					background: `radial-gradient(ellipse at 50% 65%, ${glow}, transparent 55%), radial-gradient(ellipse at 20% 20%, color-mix(in oklch, var(--brand) 15%, transparent) 0%, transparent 60%)`,
				}}
			/>

			{/* Bottom scrim to background */}
			<div
				className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3"
				style={{
					background: "linear-gradient(to bottom, transparent, var(--background) 100%)",
				}}
			/>

			{/* Side label — editorial film metadata */}
			<div className="pointer-events-none absolute top-1/2 right-5 hidden -translate-y-1/2 rotate-90 origin-right font-mono text-[10px] tracking-[0.3em] text-ink-faint uppercase lg:block">
				<span className="text-brand-ink">Annual review</span>
				<span className="mx-3 text-ink-whisper">·</span>
				<span>{year}</span>
				<span className="mx-3 text-ink-whisper">·</span>
				<span>Slide 01 / 08</span>
			</div>

			<div className="relative z-10 w-full px-6 md:px-14">
				<div
					className="mx-auto max-w-[900px] text-center"
					style={{ animation: "fadeIn 0.8s ease-out both" }}
				>
					{/* Editorial eyebrow */}
					<div className="mb-10 flex items-center justify-center gap-3 font-mono text-[11px] tracking-[0.24em] text-brand-ink uppercase">
						<span className="h-px w-10 bg-rule" />
						<span>Your year in film</span>
						<span className="h-px w-10 bg-rule" />
					</div>

					{/* The year — giant Fraunces */}
					<h1
						className="font-serif text-[8rem] font-medium leading-[0.82] tracking-[-0.04em] text-ink tabular-nums sm:text-[10rem] md:text-[14rem]"
						style={{ animation: "fadeUp 0.9s ease-out 0.15s both" }}
					>
						{year}
					</h1>

					{/* Subhead — italic reel label */}
					<p
						className="mt-2 font-serif text-2xl italic text-ink-2 md:text-4xl"
						style={{ animation: "fadeUp 0.7s ease-out 0.3s both" }}
					>
						a private reel.
					</p>

					{/* Key stats as mono inline — quiet, not pills */}
					<div
						className="mt-12 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 font-mono text-[11px] tracking-[0.2em] text-ink-dim uppercase"
						style={{ animation: "fadeUp 0.6s ease-out 0.45s both" }}
					>
						<span>
							<span className="text-ink tabular-nums">
								<AnimatedCounter value={totalPlays} />
							</span>{" "}
							titles
						</span>
						<span className="text-ink-whisper">·</span>
						<span>
							<span className="text-ink tabular-nums">
								<AnimatedCounter value={totalHours} delay={100} />
							</span>{" "}
							hours
						</span>
						<span className="text-ink-whisper">·</span>
						<span>
							<span className="text-ink tabular-nums">
								<AnimatedCounter value={uniqueTitles} delay={200} />
							</span>{" "}
							unique
						</span>
					</div>
				</div>

				{/* Year strip — prev/current/next properly labeled */}
				<div
					className="mt-20 flex items-center justify-center gap-6 font-mono text-[12px] tracking-[0.18em] uppercase"
					style={{ animation: "fadeUp 0.5s ease-out 0.6s both" }}
				>
					<Link
						href={`/stats/year/${year - 1}`}
						className="text-ink-faint transition-colors hover:text-ink-dim"
					>
						← {year - 1}
					</Link>
					<span className="text-rule">·</span>
					<span className="text-brand-ink">{year}</span>
					<span className="text-rule">·</span>
					<Link
						href={`/stats/year/${year + 1}`}
						className="text-ink-faint transition-colors hover:text-ink-dim"
					>
						{year + 1} →
					</Link>
				</div>

				{/* Tap hint to scroll — mono */}
				<div
					className="mt-10 text-center font-mono text-[10px] tracking-[0.22em] text-ink-whisper uppercase"
					style={{ animation: "fadeIn 0.5s ease-out 0.9s both" }}
				>
					Scroll for the rest of the reel ↓
				</div>
			</div>
		</section>
	);
}
