import Image from "next/image";
import Link from "next/link";

import { AnimateIn } from "@/components/ui/animate-in";
import { tmdbProfileUrl } from "@/lib/constants";

interface ActorItem {
	name: string;
	count: number;
	profilePath: string | null;
	personId: number | null;
}

/**
 * Per critique #4 major: "The actor row is the generic IMDb/Wikipedia treatment.
 * Cinematic would be tall portrait cards with tinted duotone, the count burned
 * into a corner like film-credit typography."
 *
 * Vertical 2:3 portrait frames with bottom-up scrim and Fraunces-overprinted
 * count at bottom-left. Think film credits, not LinkedIn.
 */
export function StatsActors({ actorData }: { actorData: ActorItem[] }) {
	return (
		<AnimateIn>
			<section className="mx-auto max-w-[1400px] px-4 pt-16 md:px-12 md:pt-24">
				<div className="mb-8 border-b border-rule pb-5 md:mb-10">
					<div className="mb-2 font-mono text-[11px] tracking-[0.2em] text-ink-faint uppercase">
						Your cast
					</div>
					<h2 className="font-serif text-3xl font-medium leading-[1.1] tracking-[-0.015em] text-ink md:text-5xl">
						The faces you <em className="italic text-brand-ink">return to.</em>
					</h2>
				</div>

				<div className="scrollbar-hide flex gap-4 overflow-x-auto pb-4 md:gap-5">
					{actorData.map(({ name, count, profilePath, personId }, i) => {
						const photoUrl = profilePath ? tmdbProfileUrl(profilePath, "md") : null;
						return (
							<Link
								key={name}
								href={personId ? `/person/${personId}` : "#"}
								className="group relative flex-shrink-0"
								style={{ animation: `fadeUp 0.4s ease-out ${0.05 + i * 0.05}s both` }}
							>
								<div className="relative aspect-[2/3] w-[160px] overflow-hidden rounded-sm border border-rule bg-panel transition-all duration-300 group-hover:border-ink-dim md:w-[180px]">
									{photoUrl ? (
										<Image
											src={photoUrl}
											alt={name}
											fill
											sizes="180px"
											className="object-cover transition-all duration-500 group-hover:scale-[1.04]"
										/>
									) : (
										<div className="flex h-full w-full items-center justify-center bg-panel-2 font-serif text-4xl font-medium text-ink-faint">
											{name
												.split(" ")
												.map((n) => n[0])
												.join("")
												.slice(0, 2)}
										</div>
									)}

									{/* Duotone ember tint on hover */}
									<div
										className="pointer-events-none absolute inset-0 opacity-0 mix-blend-multiply transition-opacity duration-300 group-hover:opacity-100"
										style={{
											background:
												"linear-gradient(180deg, transparent 0%, color-mix(in oklch, var(--brand) 30%, transparent) 100%)",
										}}
									/>

									{/* Bottom scrim for text legibility */}
									<div className="pointer-events-none absolute inset-x-0 bottom-0 h-[55%] bg-gradient-to-t from-black/95 via-black/50 to-transparent" />

									{/* Film-credit overprint — index + count bottom-left */}
									<div className="absolute bottom-0 left-0 right-0 px-4 pb-4">
										<div className="font-mono text-[9px] tracking-[0.2em] text-ink-faint uppercase">
											{String(i + 1).padStart(2, "0")}
										</div>
										<div className="mt-0.5 flex items-baseline gap-2">
											<span className="font-serif text-4xl font-medium leading-none text-brand-ink tabular-nums">
												{count}
											</span>
											<span className="font-mono text-[9px] tracking-[0.18em] text-ink-dim uppercase">
												titles
											</span>
										</div>
									</div>
								</div>

								<p className="mt-3 max-w-[160px] font-serif text-[15px] font-medium leading-tight tracking-[-0.005em] text-ink transition-colors group-hover:text-brand-ink md:max-w-[180px] md:text-base">
									{name}
								</p>
							</Link>
						);
					})}
				</div>
			</section>
		</AnimateIn>
	);
}
