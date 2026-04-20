"use client";

import { ChevronLeft, Dice5 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMemo } from "react";
import { tmdbPosterUrl } from "@/lib/constants";
import { useTraktProgressContext } from "@/lib/hooks/trakt-progress-context";
import { useDiary } from "@/lib/hooks/use-diary";
import type { Platform } from "@/lib/platforms";
import { getPlatformLogoUrl, PLATFORMS } from "@/lib/platforms";
import { cn } from "@/lib/utils";
import { buildWatchedContext, shouldHideForDiscovery } from "@/lib/watched-filter";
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
	const { getCompletedShowIds } = useTraktProgressContext();

	// Display count = any diary entry (loose "you've logged this") — intentional,
	// unchanged semantics. Canonical hide-rule applies only to the roulette pick.
	const watchedCount = useMemo(() => {
		if (!loaded || entries.length === 0) return 0;
		const watchedIds = new Set(entries.map((e) => e.titleId));
		return allItems.filter((item) => watchedIds.has(item.id)).length;
	}, [entries, loaded, allItems]);

	const handleRoulette = () => {
		// Canonical discovery rule: movies on any diary entry, TV only Trakt-completed.
		const ctx = buildWatchedContext(entries, getCompletedShowIds());
		const unwatched = allItems.filter((item) => !shouldHideForDiscovery(item, ctx));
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
					className="mb-4 inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.2em] text-ink-dim uppercase transition-colors hover:text-brand-ink md:hidden"
				>
					<ChevronLeft className="h-3.5 w-3.5" />
					Platforms
				</Link>

				{/* Platform identity + roulette */}
				<div className="flex items-center justify-between gap-4">
					<div className="flex items-center gap-4 min-w-0">
						<div className="flex h-16 w-16 flex-shrink-0 items-center justify-center overflow-hidden border border-rule md:h-20 md:w-20">
							<Image
								src={getPlatformLogoUrl(platform.logoPath)}
								alt={platform.name}
								width={80}
								height={80}
								priority
								className="h-full w-full object-cover"
							/>
						</div>
						<div className="min-w-0">
							<div className="flex items-center gap-2 font-mono text-[10px] tracking-[0.2em] text-ink-faint uppercase">
								<span className="text-brand-ink">PLATFORM</span>
								<span className="text-brand">·</span>
								<span>Streaming · US</span>
							</div>
							<h1 className="mt-2 font-serif text-3xl font-medium leading-[0.95] tracking-[-0.02em] text-ink md:text-5xl">
								{platform.name}
							</h1>
							{loaded && watchedCount > 0 && (
								<p className="mt-2 font-mono text-[10px] tracking-[0.18em] text-ink-faint uppercase tabular-nums">
									{watchedCount} watched from this catalog
								</p>
							)}
						</div>
					</div>

					<button
						type="button"
						onClick={handleRoulette}
						className="flex flex-shrink-0 items-center gap-2 border border-rule bg-transparent px-4 py-2.5 font-mono text-[11px] tracking-[0.18em] text-ink-dim uppercase transition-colors hover:border-brand hover:text-brand-ink"
					>
						<Dice5 className="h-4 w-4" />
						<span className="hidden sm:inline">Surprise Me</span>
					</button>
				</div>

				{/* Provider switcher — canonical sharp buttons, no glow */}
				<div className="mt-6 flex gap-0 overflow-x-auto pb-2 scrollbar-hide">
					{PLATFORMS.map((p, i) => {
						const isActive = pathname === `/platforms/${p.slug}`;
						return (
							<Link
								key={p.slug}
								href={`/platforms/${p.slug}`}
								className={cn(
									"flex shrink-0 items-center gap-2 border px-3 py-2 font-mono text-[10px] tracking-[0.16em] uppercase transition-colors",
									isActive
										? "border-brand bg-panel-2 text-ink"
										: "border-rule bg-transparent text-ink-dim hover:border-ink-dim hover:text-ink",
									i > 0 && "-ml-px",
								)}
							>
								<Image
									src={getPlatformLogoUrl(p.logoPath)}
									alt={p.name}
									width={20}
									height={20}
									className="h-5 w-5"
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
