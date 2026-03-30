"use client";

import { BarChart3, Bookmark, Film, Monitor, Search, Sparkles } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

const NAV_ITEMS = [
	{ href: "/", label: "Home", icon: Film },
	{ href: "/search", label: "Search", icon: Search },
	{ href: "/platforms", label: "Platforms", icon: Monitor },
	{ href: "/mood", label: "Mood", icon: Sparkles },
	{ href: "/watchlist", label: "Watchlist", icon: Bookmark },
	{ href: "/stats", label: "Stats", icon: BarChart3 },
] as const;

export function MobileNav() {
	const pathname = usePathname();

	return (
		<nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-background/90 backdrop-blur-xl backdrop-saturate-[1.4] md:hidden">
			<div className="flex h-16 items-center justify-around">
				{NAV_ITEMS.map((item) => {
					const isActive = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
					return (
						<Link
							key={item.href}
							href={item.href}
							className={cn(
								"flex flex-col items-center gap-1 px-2 py-1 text-[10px] transition-colors",
								isActive ? "text-accent-red" : "text-text-muted",
							)}
						>
							<div className="relative">
								<item.icon className="h-5 w-5" />
								{isActive && (
									<span className="absolute -bottom-1.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-accent-red shadow-[0_0_6px_var(--accent-red-glow)]" />
								)}
							</div>
							{item.label}
						</Link>
					);
				})}
			</div>
		</nav>
	);
}
