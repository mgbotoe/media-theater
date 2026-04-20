"use client";

import { ChevronLeft } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { SafePoster } from "@/components/media/safe-poster";
import { getPlatformLogoUrl, PLATFORMS } from "@/lib/platforms";
import type { MediaCard } from "@/types/media";

interface PlatformLobbyProps {
	previews: Record<string, MediaCard[]>;
}

export function PlatformLobby({ previews }: PlatformLobbyProps) {
	return (
		<div className="mx-auto max-w-[1400px] px-4 py-12 md:px-12 md:py-16">
			<Link
				href="/"
				className="mb-4 inline-flex items-center gap-1 font-mono text-[10px] tracking-[0.18em] text-ink-faint uppercase transition-colors hover:text-ink md:hidden"
			>
				<ChevronLeft className="h-3 w-3" />
				Home
			</Link>

			{/* Editorial header */}
			<div className="mb-12 max-w-[680px] md:mb-16">
				<div className="mb-4 flex items-center gap-2.5 font-mono text-[11px] tracking-[0.2em] text-ink-dim uppercase">
					<span className="text-brand-ink">/08/</span>
					<span>The Theater Lobby</span>
				</div>
				<h1 className="font-serif text-5xl font-medium leading-[0.95] tracking-[-0.02em] text-ink md:text-7xl">
					Pick your
					<em className="italic text-brand-ink"> theater.</em>
				</h1>
				<p className="mt-4 font-serif text-lg italic text-ink-dim md:text-xl">
					Walk the marquee. See what&apos;s lit up tonight.
				</p>
			</div>

			<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-5">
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

			<p className="mt-10 text-center font-mono text-[10px] tracking-[0.2em] text-ink-whisper uppercase">
				Availability · US Region
			</p>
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

	const validPreviews = previews.slice(0, 5).filter((p) => p.posterPath);
	const count = validPreviews.length;

	const handleMouseEnter = () => {
		for (let i = 0; i < count; i++) {
			const el = posterRefs.current[i];
			if (el) el.style.transform = "translateY(-6px)";
		}
	};

	const handleMouseLeave = () => {
		for (let i = 0; i < count; i++) {
			const el = posterRefs.current[i];
			if (el) el.style.transform = "translateY(0)";
		}
	};

	return (
		<Link
			href={`/platforms/${slug}`}
			className="group relative flex flex-col overflow-hidden rounded-sm border border-rule bg-panel transition-all duration-300 hover:border-ink-dim"
			onMouseEnter={handleMouseEnter}
			onMouseLeave={handleMouseLeave}
		>
			{/* Spotlight vignette — brand-tinted wash from top */}
			<div
				className="pointer-events-none absolute inset-x-0 top-0 h-[180px] opacity-40 transition-opacity duration-500 group-hover:opacity-80"
				style={{
					background: `radial-gradient(ellipse 80% 100% at 50% 0%, ${color}25 0%, transparent 70%)`,
				}}
			/>

			{/* Marquee header — logo center */}
			<div className="relative z-10 flex flex-col items-center gap-3 px-6 pt-10 pb-6">
				<div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-sm border border-rule bg-background shadow-md transition-transform duration-300 group-hover:scale-105 md:h-20 md:w-20">
					<Image
						src={getPlatformLogoUrl(logoPath)}
						alt={name}
						width={80}
						height={80}
						className="h-full w-full object-cover"
					/>
				</div>
				<span className="font-serif text-xl font-medium tracking-[-0.01em] text-ink md:text-2xl">
					{name}
				</span>
				<span className="font-mono text-[10px] tracking-[0.2em] text-ink-faint uppercase">
					Now showing
				</span>
			</div>

			{/* Filmstrip — 5 posters edge-to-edge */}
			{count >= 2 && (
				<div className="relative z-10 flex gap-1.5 border-t border-rule bg-background/40 px-4 py-4">
					{(() => {
						posterRefs.current = [];
						return validPreviews.map((preview, i) => (
							<div
								key={preview.id}
								ref={(el) => {
									posterRefs.current[i] = el;
								}}
								className="flex-1 overflow-hidden rounded-sm shadow-md transition-all duration-300"
							>
								<SafePoster
									posterPath={preview.posterPath}
									title=""
									size="sm"
									width={90}
									height={135}
									className="aspect-[2/3] w-full object-cover"
								/>
							</div>
						));
					})()}
				</div>
			)}
		</Link>
	);
}
