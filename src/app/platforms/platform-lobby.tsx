"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { tmdbPosterUrl } from "@/lib/constants";
import { getPlatformLogoUrl, PLATFORMS } from "@/lib/platforms";
import type { MediaCard } from "@/types/media";

interface PlatformLobbyProps {
	previews: Record<string, MediaCard[]>;
}

export function PlatformLobby({ previews }: PlatformLobbyProps) {
	return (
		<div className="mx-auto max-w-[1400px] px-4 py-10 md:px-12">
			<div className="mb-10 text-center">
				<h1 className="font-heading text-3xl font-bold text-text-primary md:text-4xl">
					Pick Your Theater
				</h1>
				<p className="mt-2 text-sm text-text-muted">Browse what's streaming on each platform</p>
			</div>

			<div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
				{PLATFORMS.map((platform) => (
					<TheaterCard
						key={platform.slug}
						slug={platform.slug}
						name={platform.name}
						color={platform.color}
						logoPath={platform.logoPath}
						previews={previews[platform.slug] ?? []}
					/>
				))}
			</div>

			<p className="mt-8 text-center text-xs text-text-muted/60">Availability based on US region</p>
		</div>
	);
}

function TheaterCard({
	slug,
	name,
	color,
	logoPath,
	previews,
}: {
	slug: string;
	name: string;
	color: string;
	logoPath: string;
	previews: MediaCard[];
}) {
	const posterRefs = useRef<(HTMLDivElement | null)[]>([]);

	const handleMouseEnter = () => {
		for (let i = 0; i < posterRefs.current.length; i++) {
			const el = posterRefs.current[i];
			if (el) el.style.transform = `translateY(-4px) rotate(${(i - 1.5) * 2}deg)`;
		}
	};

	const handleMouseLeave = () => {
		for (let i = 0; i < posterRefs.current.length; i++) {
			const el = posterRefs.current[i];
			if (el) el.style.transform = `rotate(${(i - 1.5) * 1}deg)`;
		}
	};

	return (
		<Link
			href={`/platforms/${slug}`}
			className="theater-card group relative flex flex-col overflow-hidden rounded-2xl border border-white/[0.06] transition-all duration-300 hover:-translate-y-1"
			style={
				{
					"--brand-color": color,
					background: "rgba(18, 18, 38, 0.55)",
					backdropFilter: "blur(24px)",
				} as React.CSSProperties
			}
			onMouseEnter={handleMouseEnter}
			onMouseLeave={handleMouseLeave}
		>
			{/* Hover shadow/border overlay — pure CSS, no re-render */}
			<div
				className="pointer-events-none absolute inset-0 rounded-2xl opacity-0 transition-opacity duration-300 group-hover:opacity-100"
				style={{
					boxShadow: `0 8px 40px ${color}25, 0 0 20px ${color}15`,
					border: `1px solid ${color}30`,
				}}
			/>

			{/* Brand gradient glow */}
			<div
				className="absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
				style={{
					background: `radial-gradient(ellipse at 50% 0%, ${color}20 0%, transparent 70%)`,
				}}
			/>

			{/* Logo + name */}
			<div className="relative z-10 flex flex-col items-center gap-3 px-4 pt-6 pb-4">
				<div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-xl border border-white/10 shadow-md transition-transform duration-300 group-hover:scale-110 md:h-16 md:w-16">
					<Image
						src={getPlatformLogoUrl(logoPath)}
						alt={name}
						width={64}
						height={64}
						className="h-full w-full object-cover"
					/>
				</div>
				<span className="text-sm font-semibold text-text-primary">{name}</span>
			</div>

			{/* Poster previews — peeking out at the bottom */}
			{previews.length > 0 && (
				<div className="relative z-10 flex justify-center gap-1.5 px-3 pb-4">
					{previews.slice(0, 4).map((preview, i) => {
						const posterUrl = tmdbPosterUrl(preview.posterPath, "sm");
						if (!posterUrl) return null;
						return (
							<div
								key={preview.id}
								ref={(el) => {
									posterRefs.current[i] = el;
								}}
								className="overflow-hidden rounded-md shadow-md transition-transform duration-300"
								style={{
									transform: `rotate(${(i - 1.5) * 1}deg)`,
									width: "48px",
								}}
							>
								<Image
									src={posterUrl}
									alt=""
									width={48}
									height={72}
									className="h-[72px] w-[48px] object-cover"
								/>
							</div>
						);
					})}
				</div>
			)}
		</Link>
	);
}
