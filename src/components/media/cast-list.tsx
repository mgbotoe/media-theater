"use client";

import { ChevronLeft, ChevronRight, User } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { tmdbProfileUrl } from "@/lib/constants";
import { useHorizontalScroll } from "@/lib/hooks/use-horizontal-scroll";
import type { CastMember } from "@/types/media";

interface CastListProps {
	cast: CastMember[];
	className?: string;
}

export function CastList({ cast, className }: CastListProps) {
	const { scrollRef, canScrollLeft, canScrollRight, scroll } = useHorizontalScroll(300);

	if (cast.length === 0) return null;

	return (
		<section className={className}>
			<h2 className="mb-3 font-heading text-xl font-bold text-text-primary">Cast</h2>

			<div className="group relative">
				{canScrollLeft && (
					<button
						type="button"
						onClick={() => scroll("left")}
						className="absolute left-0 top-0 z-10 hidden h-full w-8 items-center justify-center bg-gradient-to-r from-background/80 to-transparent opacity-0 transition-opacity group-hover:opacity-100 md:flex"
						aria-label="Scroll left"
					>
						<ChevronLeft className="h-5 w-5 text-text-primary" />
					</button>
				)}

				<div
					ref={scrollRef}
					className="scrollbar-hide flex gap-4 overflow-x-auto scroll-smooth pb-2"
				>
					{cast.map((member) => {
						const photoUrl = tmdbProfileUrl(member.profilePath, "md");
						return (
							<Link
								key={`${member.name}-${member.order}`}
								href={`/person/${member.personId}`}
								className="group/member w-[100px] flex-shrink-0 sm:w-[120px]"
							>
								<div className="relative aspect-[2/3] overflow-hidden rounded-lg bg-surface-raised">
									{photoUrl ? (
										<Image
											src={photoUrl}
											alt={member.name}
											fill
											sizes="120px"
											className="object-cover transition-transform duration-200 group-hover/member:scale-105"
										/>
									) : (
										<div className="flex h-full items-center justify-center">
											<User className="h-8 w-8 text-text-muted" />
										</div>
									)}
								</div>
								<p className="mt-1.5 line-clamp-1 text-xs font-medium text-text-primary transition-colors group-hover/member:text-accent-red">
									{member.name}
								</p>
								<p className="line-clamp-1 text-xs text-text-muted">{member.character}</p>
							</Link>
						);
					})}
				</div>

				{canScrollRight && (
					<button
						type="button"
						onClick={() => scroll("right")}
						className="absolute right-0 top-0 z-10 hidden h-full w-8 items-center justify-center bg-gradient-to-l from-background/80 to-transparent opacity-0 transition-opacity group-hover:opacity-100 md:flex"
						aria-label="Scroll right"
					>
						<ChevronRight className="h-5 w-5 text-text-primary" />
					</button>
				)}
			</div>
		</section>
	);
}
