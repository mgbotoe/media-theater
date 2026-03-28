"use client";

import Image from "next/image";
import Link from "next/link";
import { tmdbProfileUrl } from "@/lib/constants";
import type { CastMember } from "@/types/media";

interface CastListProps {
	cast: CastMember[];
	className?: string;
}

/**
 * Cinematic cast carousel — circular photos with purple border on hover.
 * Matches prototype's `.cast-scroll` / `.cast-member` section.
 */
export function CastList({ cast, className }: CastListProps) {
	if (cast.length === 0) return null;

	return (
		<section className={className}>
			<h3 className="mb-4 font-heading text-lg font-semibold text-text-primary">Cast</h3>
			<div className="scrollbar-hide flex gap-4 overflow-x-auto pb-2">
				{cast.map((member) => {
					const photoUrl = tmdbProfileUrl(member.profilePath, "md");
					const initials = member.name
						.split(" ")
						.map((n) => n[0])
						.join("")
						.slice(0, 2)
						.toUpperCase();

					return (
						<Link
							key={`${member.name}-${member.order}`}
							href={`/person/${member.personId}`}
							className="group w-[100px] flex-shrink-0 text-center"
						>
							{/* Circular photo */}
							<div className="mx-auto h-[100px] w-[100px] overflow-hidden rounded-full border-2 border-border transition-all duration-300 group-hover:border-accent-purple group-hover:scale-[1.06]">
								{photoUrl ? (
									<Image
										src={photoUrl}
										alt={member.name}
										width={100}
										height={100}
										className="h-full w-full object-cover"
									/>
								) : (
									<div className="flex h-full w-full items-center justify-center bg-surface-raised text-[28px] text-text-muted">
										{initials}
									</div>
								)}
							</div>

							<h5 className="mt-2 line-clamp-1 text-xs font-semibold leading-tight text-text-primary">
								{member.name}
							</h5>
							<span className="line-clamp-1 text-[11px] leading-tight text-text-muted">
								{member.character}
							</span>
						</Link>
					);
				})}
			</div>
		</section>
	);
}
