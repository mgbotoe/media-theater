"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { tmdbProfileUrl } from "@/lib/constants";
import type { CastMember } from "@/types/media";

interface CastListProps {
	cast: CastMember[];
	className?: string;
}

/**
 * Cinematic cast carousel — circular photos with purple border on hover.
 * Scroll-triggered stagger animation on each member (60ms apart).
 */
export function CastList({ cast, className }: CastListProps) {
	const ref = useRef<HTMLDivElement>(null);
	const [visible, setVisible] = useState(false);

	useEffect(() => {
		const el = ref.current;
		if (!el) return;

		if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
			setVisible(true);
			return;
		}

		const observer = new IntersectionObserver(
			([entry]) => {
				if (entry.isIntersecting) {
					setVisible(true);
					observer.unobserve(el);
				}
			},
			{ threshold: 0.1, rootMargin: "0px 0px -40px 0px" },
		);
		observer.observe(el);
		return () => observer.disconnect();
	}, []);

	if (cast.length === 0) return null;

	return (
		<section ref={ref} className={className}>
			<div className="scrollbar-hide flex gap-4 overflow-x-auto pb-2">
				{cast.map((member, i) => {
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
							style={{
								opacity: visible ? 1 : 0,
								transform: visible ? "translateY(0)" : "translateY(8px)",
								transition: `opacity 0.4s ease-out ${visible ? i * 60 : 0}ms, transform 0.4s ease-out ${visible ? i * 60 : 0}ms`,
							}}
						>
							{/* Circular photo — canonical: rule border, brand on hover */}
							<div className="mx-auto h-[100px] w-[100px] overflow-hidden rounded-full border border-rule transition-all duration-300 group-hover:border-brand group-hover:scale-[1.04]">
								{photoUrl ? (
									<Image
										src={photoUrl}
										alt={member.name}
										width={100}
										height={100}
										className="h-full w-full object-cover grayscale-[0.25] transition-all duration-300 group-hover:grayscale-0"
									/>
								) : (
									<div className="flex h-full w-full items-center justify-center bg-panel-2 font-serif text-[28px] text-ink-faint">
										{initials}
									</div>
								)}
							</div>

							<h5 className="mt-2.5 line-clamp-1 font-serif text-sm font-medium leading-tight text-ink transition-colors group-hover:text-brand-ink">
								{member.name}
							</h5>
							<span className="mt-0.5 line-clamp-1 font-serif text-[12px] italic leading-tight text-ink-dim">
								{member.character}
							</span>
						</Link>
					);
				})}
			</div>
		</section>
	);
}
