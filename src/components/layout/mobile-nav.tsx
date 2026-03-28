"use client";

import { Bookmark, BookOpen, Film, Search, Sparkles } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

const NAV_ITEMS = [
	{ href: "/", label: "Home", icon: Film },
	{ href: "/search", label: "Search", icon: Search },
	{ href: "/mood", label: "Mood", icon: Sparkles },
	{ href: "/watchlist", label: "Watchlist", icon: Bookmark },
	{ href: "/history", label: "Diary", icon: BookOpen },
] as const;

export function MobileNav() {
	const pathname = usePathname();

	return (
		<nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-background/90 backdrop-blur-md md:hidden">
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
							<item.icon className="h-5 w-5" />
							{item.label}
						</Link>
					);
				})}
			</div>
		</nav>
	);
}
