"use client";

import { ChevronLeft, Dice5 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMemo } from "react";
import { tmdbPosterUrl } from "@/lib/constants";
import { useDiary } from "@/lib/hooks/use-diary";
import type { Platform } from "@/lib/platforms";
import { getPlatformLogoUrl, PLATFORMS } from "@/lib/platforms";
import { cn } from "@/lib/utils";
import type { MediaCard } from "@/types/media";

interface PlatformHeroProps {
	platform: Platform;
	posterPath: string | null;
	allItems: MediaCard[];
}

export function PlatformHero({ platform, posterPath, allItems }: PlatformHeroProps) {
	const pathname = usePathname();
	const router = useRouter();
	const backdropUrl = posterPath ? tmdbPosterUrl(posterPath, "xl") : null;
	const { entries, loaded } = useDiary();

	const watchedCount = useMemo(() => {
		if (!loaded || entries.length === 0) return 0;
		const watchedIds = new Set(entries.map((e) => e.titleId));
		return allItems.filter((item) => watchedIds.has(item.id)).length;
	}, [entries, loaded, allItems]);

	const handleRoulette = () => {
		const watchedIds = new Set(entries.map((e) => e.titleId));
		const unwatched = allItems.filter((item) => !watchedIds.has(item.id));
		const pool = unwatched.length > 0 ? unwatched : allItems;
		const pick = pool[Math.floor(Math.random() * pool.length)];
		if (pick) router.push(`/title/${pick.id}`);
	};

	return (
		<section className="relative overflow-hidden pb-6 pt-14">
			{/* Brand color gradient backdrop */}
			<div
				className="absolute inset-0 opacity-30"
				style={{
					background: `radial-gradient(ellipse at 50% 0%, ${platform.color}40 0%, transparent 70%)`,
				}}
			/>

			{/* Blurred poster ambient layer */}
			{backdropUrl && (
				<>
					<div
						className="absolute inset-[-40px] bg-cover bg-center opacity-20 blur-[60px] brightness-[0.3] saturate-[1.4]"
						style={{ backgroundImage: `url(${backdropUrl})` }}
					/>
					<div
						className="absolute inset-0"
						style={{
							background:
								"linear-gradient(to bottom, var(--background) 0%, transparent 30%, var(--background) 100%)",
						}}
					/>
				</>
			)}

			<div className="relative z-10 mx-auto max-w-[1400px] px-4 pt-10 md:px-12 md:pt-14">
				<Link
					href="/platforms"
					className="mb-4 inline-flex items-center gap-1 text-xs text-text-muted transition-colors hover:text-text-primary md:hidden"
				>
					<ChevronLeft className="h-3.5 w-3.5" />
					Platforms
				</Link>
				{/* Platform identity + roulette */}
				<div className="flex items-center justify-between">
					<div className="flex items-center gap-4">
						<div
							className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border border-border shadow-lg md:h-20 md:w-20"
							style={{ boxShadow: `0 0 30px ${platform.color}30` }}
						>
							<Image
								src={getPlatformLogoUrl(platform.logoPath)}
								alt={platform.name}
								width={80}
								height={80}
								priority
								className="h-full w-full object-cover"
							/>
						</div>
						<div>
							<h1 className="font-heading text-2xl font-bold text-text-primary md:text-3xl">
								{platform.name}
							</h1>
							<p className="mt-0.5 text-sm text-text-muted">
								Streaming in US
								{loaded && watchedCount > 0 && (
									<span className="ml-2 text-text-secondary">· {watchedCount} watched</span>
								)}
							</p>
						</div>
					</div>

					<button
						type="button"
						onClick={handleRoulette}
						className="flex items-center gap-2 rounded-xl border border-accent-purple/20 bg-accent-purple/8 px-4 py-2.5 text-sm font-semibold text-accent-purple transition-all duration-200 hover:bg-accent-purple/15 hover:shadow-[0_0_16px_var(--accent-purple-glow)]"
					>
						<Dice5 className="h-4 w-4" />
						<span className="hidden sm:inline">Surprise Me</span>
					</button>
				</div>

				{/* Provider switcher */}
				<div className="mt-6 flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
					{PLATFORMS.map((p) => {
						const isActive = pathname === `/platforms/${p.slug}`;
						return (
							<Link
								key={p.slug}
								href={`/platforms/${p.slug}`}
								className={cn(
									"flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-all duration-200",
									isActive
										? "border-accent-purple/20 bg-black/[0.08] text-text-primary"
										: "border-border bg-surface-secondary text-text-muted hover:bg-black/[0.06] hover:text-text-primary",
								)}
								style={isActive ? { boxShadow: `0 0 12px ${p.color}30` } : undefined}
							>
								<Image
									src={getPlatformLogoUrl(p.logoPath)}
									alt={p.name}
									width={20}
									height={20}
									className="h-5 w-5 rounded"
								/>
								<span className="hidden sm:inline">{p.name}</span>
							</Link>
						);
					})}
				</div>
			</div>
		</section>
	);
}
