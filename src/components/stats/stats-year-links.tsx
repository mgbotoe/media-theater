import Link from "next/link";

import { AnimateIn } from "@/components/ui/animate-in";
import { SectionLabel } from "./shared";

export function StatsYearLinks({ years }: { years: [number, number][] }) {
	return (
		<AnimateIn>
			<section className="mx-auto max-w-[1400px] px-4 pt-10 md:pt-16 md:px-12">
				<SectionLabel label="Year in Review" />
				<h2 className="mt-2 font-heading text-3xl font-bold text-text-primary md:text-4xl">
					Your story, year by year
				</h2>
				<div className="mt-8 grid gap-3 sm:grid-cols-2 md:grid-cols-3">
					{years.map(([year, count], i) => (
						<Link
							key={year}
							href={`/stats/year/${year}`}
							className="group relative overflow-hidden rounded-2xl border border-white/[0.06] bg-white/[0.03] px-6 py-6 transition-all duration-300 hover:-translate-y-1 hover:border-accent-purple/30 hover:shadow-[0_12px_40px_rgba(0,0,0,0.4)]"
							style={{ animation: `fadeUp 0.35s ease-out ${0.05 + i * 0.05}s both` }}
						>
							<span className="font-heading text-4xl font-bold text-text-primary transition-colors group-hover:text-accent-purple">
								{year}
							</span>
							<p className="mt-1 text-sm text-text-muted">{count} plays</p>
							<span className="absolute right-6 top-1/2 -translate-y-1/2 text-lg text-text-muted transition-all group-hover:translate-x-1 group-hover:text-accent-purple">
								→
							</span>
						</Link>
					))}
				</div>
			</section>
		</AnimateIn>
	);
}
