import Image from "next/image";
import Link from "next/link";

import { AnimateIn } from "@/components/ui/animate-in";
import { tmdbProfileUrl } from "@/lib/constants";
import { SectionLabel } from "./shared";

interface ActorItem {
	name: string;
	count: number;
	profilePath: string | null;
	personId: number | null;
}

export function StatsActors({ actorData }: { actorData: ActorItem[] }) {
	return (
		<AnimateIn>
			<section className="mx-auto max-w-[1400px] px-4 pt-10 md:pt-16 md:px-12">
				<SectionLabel label="Your Actors" />
				<h2 className="mt-2 font-heading text-3xl font-bold text-text-primary md:text-4xl">
					The faces you love
				</h2>
				<div className="mt-5 md:mt-8 scrollbar-hide flex gap-8 overflow-x-auto pb-4">
					{actorData.map(({ name, count, profilePath, personId }, i) => {
						const photoUrl = profilePath ? tmdbProfileUrl(profilePath, "md") : null;
						return (
							<Link
								key={name}
								href={personId ? `/person/${personId}` : "#"}
								className="group flex w-[120px] flex-shrink-0 flex-col items-center text-center"
								style={{ animation: `fadeUp 0.4s ease-out ${0.05 + i * 0.05}s both` }}
							>
								<div className="relative h-[120px] w-[120px] overflow-hidden rounded-full border-3 border-white/[0.08] transition-all duration-300 group-hover:border-accent-purple group-hover:scale-[1.08] group-hover:shadow-[0_0_30px_var(--accent-purple-glow)]">
									{photoUrl ? (
										<Image
											src={photoUrl}
											alt={name}
											fill
											sizes="120px"
											className="object-cover"
										/>
									) : (
										<div className="flex h-full w-full items-center justify-center bg-surface-raised text-2xl font-bold text-text-muted">
											{name
												.split(" ")
												.map((n) => n[0])
												.join("")
												.slice(0, 2)}
										</div>
									)}
								</div>
								<p className="mt-3 line-clamp-1 text-sm font-semibold text-text-primary transition-colors group-hover:text-accent-purple">
									{name}
								</p>
								<p className="text-xs text-text-muted">{count} titles</p>
							</Link>
						);
					})}
				</div>
			</section>
		</AnimateIn>
	);
}
