import Image from "next/image";
import Link from "next/link";

import { AnimateIn } from "@/components/ui/animate-in";
import { tmdbProfileUrl } from "@/lib/constants";
import { SectionLabel } from "./shared";

interface DirectorItem {
	name: string;
	id: number;
	profilePath: string | null;
	count: number;
}

interface StatsDirectorsProps {
	directors: DirectorItem[];
	accent?: string;
	label?: string;
	heading?: string;
}

export function StatsDirectors({
	directors,
	accent,
	label = "Your Directors",
	heading = "The minds behind the screen",
}: StatsDirectorsProps) {
	if (directors.length === 0) return null;

	return (
		<AnimateIn>
			<section className="mx-auto max-w-[1400px] px-4 pt-10 md:pt-16 md:px-12">
				<SectionLabel label={label} color={accent} />
				<h2 className="mt-2 font-heading text-3xl font-bold text-text-primary md:text-4xl">
					{heading}
				</h2>
				<div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
					{directors.slice(0, 5).map(({ name, id, profilePath, count }, i) => {
						const photoUrl = profilePath ? tmdbProfileUrl(profilePath, "md") : null;
						return (
							<Link
								key={id}
								href={`/person/${id}`}
								className="group flex flex-col items-center text-center"
								style={{ animation: `fadeUp 0.4s ease-out ${0.05 + i * 0.06}s both` }}
							>
								<div className="relative h-28 w-28 overflow-hidden rounded-2xl border-2 border-white/[0.06] transition-all duration-300 group-hover:border-accent-purple group-hover:scale-[1.06] group-hover:shadow-[0_0_24px_var(--accent-purple-glow)]">
									{photoUrl ? (
										<Image src={photoUrl} alt={name} fill sizes="112px" className="object-cover" />
									) : (
										<div className="flex h-full w-full items-center justify-center bg-surface-raised text-xl font-bold text-text-muted">
											{name
												.split(" ")
												.map((n) => n[0])
												.join("")
												.slice(0, 2)}
										</div>
									)}
									<div
										className="absolute top-1.5 right-1.5 flex h-6 min-w-6 items-center justify-center rounded-lg px-1.5 text-[10px] font-bold text-white backdrop-blur-sm"
										style={{
											backgroundColor: `color-mix(in srgb, ${accent || "var(--accent-purple)"} 70%, black)`,
										}}
									>
										{count}
									</div>
								</div>
								<p className="mt-3 line-clamp-1 text-sm font-semibold text-text-primary transition-colors group-hover:text-accent-purple">
									{name}
								</p>
								<p className="text-xs text-text-muted">
									{count} {count === 1 ? "title" : "titles"}
								</p>
							</Link>
						);
					})}
				</div>
			</section>
		</AnimateIn>
	);
}
