"use client";

import {
	BarChart3,
	CalendarDays,
	Film,
	LayoutGrid,
	MonitorPlay,
	MoreHorizontal,
	Search,
	Sparkles,
	Users,
	X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { cn } from "@/lib/utils";

const PRIMARY_ITEMS = [
	{ href: "/", label: "Home", icon: Film },
	{ href: "/search", label: "Search", icon: Search },
	{ href: "/calendar", label: "Calendar", icon: CalendarDays },
	{ href: "/mood", label: "Mood", icon: Sparkles },
] as const;

const MORE_ITEMS = [
	{ href: "/platforms", label: "Platforms", icon: MonitorPlay },
	{ href: "/watchlist", label: "Watchlist", icon: LayoutGrid },
	{ href: "/vote", label: "Vote Night", icon: Users },
	{ href: "/stats", label: "Stats", icon: BarChart3 },
] as const;

/** Check if pathname matches any "More" item */
function isMoreActive(pathname: string): boolean {
	return MORE_ITEMS.some((item) => pathname.startsWith(item.href));
}

export function MobileNav() {
	const pathname = usePathname();
	const [open, setOpen] = useState(false);

	// Close sheet on navigation
	// biome-ignore lint/correctness/useExhaustiveDependencies: pathname change triggers close
	useEffect(() => {
		setOpen(false);
	}, [pathname]);

	const toggle = useCallback(() => setOpen((prev) => !prev), []);

	return (
		<>
			{/* Backdrop */}
			{open && (
				<button
					type="button"
					className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm md:hidden"
					onClick={() => setOpen(false)}
					aria-label="Close menu"
				/>
			)}

			{/* Bottom sheet */}
			<div
				className={cn(
					"fixed right-0 bottom-16 left-0 z-50 rounded-t-2xl border-t border-border bg-background/95 backdrop-blur-xl transition-transform duration-300 ease-out md:hidden",
					open ? "translate-y-0" : "translate-y-full",
				)}
			>
				<div className="grid grid-cols-4 gap-2 px-4 py-5">
					{MORE_ITEMS.map((item) => {
						const isActive = pathname.startsWith(item.href);
						return (
							<Link
								key={item.href}
								href={item.href}
								className={cn(
									"flex flex-col items-center gap-2 rounded-xl px-2 py-3 transition-colors",
									isActive
										? "bg-accent-red/10 text-accent-red"
										: "text-text-muted hover:bg-surface-raised/60 hover:text-text-primary",
								)}
							>
								<item.icon className="h-5 w-5" />
								<span className="text-[11px] font-medium">{item.label}</span>
							</Link>
						);
					})}
				</div>
			</div>

			{/* Nav bar */}
			<nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-background/90 backdrop-blur-xl backdrop-saturate-[1.4] md:hidden">
				<div className="flex h-16 items-center justify-around">
					{PRIMARY_ITEMS.map((item) => {
						const isActive = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
						return (
							<Link
								key={item.href}
								href={item.href}
								className={cn(
									"flex flex-col items-center gap-1 px-2 py-1 text-[11px] transition-colors",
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

					{/* More button */}
					<button
						type="button"
						onClick={toggle}
						className={cn(
							"flex flex-col items-center gap-1 px-2 py-1 text-[11px] transition-colors",
							open || isMoreActive(pathname) ? "text-accent-red" : "text-text-muted",
						)}
					>
						<div className="relative">
							{open ? <X className="h-5 w-5" /> : <MoreHorizontal className="h-5 w-5" />}
							{!open && isMoreActive(pathname) && (
								<span className="absolute -bottom-1.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-accent-red shadow-[0_0_6px_var(--accent-red-glow)]" />
							)}
						</div>
						More
					</button>
				</div>
			</nav>
		</>
	);
}
