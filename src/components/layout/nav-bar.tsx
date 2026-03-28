"use client";

import {
	BarChart3,
	Bookmark,
	BookOpen,
	Calendar,
	Film,
	Heart,
	Search,
	Settings,
	Sparkles,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";
import { ThemeToggle } from "./theme-toggle";

const NAV_LINKS = [
	{ href: "/", label: "Home", icon: Film },
	{ href: "/search", label: "Search", icon: Search },
	{ href: "/watchlist", label: "Watchlist", icon: Bookmark },
	{ href: "/mood", label: "Mood", icon: Sparkles },
	{ href: "/calendar", label: "Calendar", icon: Calendar },
	{ href: "/favorites", label: "Favorites", icon: Heart },
	{ href: "/history", label: "History", icon: BookOpen },
	{ href: "/stats", label: "Stats", icon: BarChart3 },
	{ href: "/settings", label: "Settings", icon: Settings },
] as const;

export function NavBar() {
	const pathname = usePathname();

	return (
		<header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-md">
			<nav className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4">
				<Link
					href="/"
					className="flex items-center gap-2 font-heading text-xl font-bold text-text-primary"
				>
					<Film className="h-6 w-6 text-accent-red" />
					CineVault
				</Link>

				<div className="hidden items-center gap-1 md:flex">
					{NAV_LINKS.map((link) => {
						const isActive = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
						return (
							<Link
								key={link.href}
								href={link.href}
								className={cn(
									"flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
									isActive
										? "bg-surface-raised text-text-primary"
										: "text-text-secondary hover:bg-surface-raised hover:text-text-primary",
								)}
							>
								<link.icon className="h-4 w-4" />
								{link.label}
							</Link>
						);
					})}
				</div>

				<ThemeToggle />
			</nav>
		</header>
	);
}
