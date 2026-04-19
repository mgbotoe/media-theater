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
	{ href: "/platforms", label: "Theaters", icon: MonitorPlay },
	{ href: "/watchlist", label: "Watchlist", icon: LayoutGrid },
	{ href: "/vote", label: "Vote", icon: Users },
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
					className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden"
					onClick={() => setOpen(false)}
					aria-label="Close menu"
				/>
			)}

			{/* Bottom sheet */}
			<div
				className={cn(
					"fixed right-0 left-0 z-50 rounded-t-sm border-t border-rule bg-panel transition-transform duration-300 ease-out md:hidden",
					open ? "translate-y-0" : "translate-y-full",
				)}
				style={{ bottom: "calc(4rem + env(safe-area-inset-bottom))" }}
			>
				<div className="grid grid-cols-4 gap-2 px-4 py-5">
					{MORE_ITEMS.map((item) => {
						const isActive = pathname.startsWith(item.href);
						return (
							<Link
								key={item.href}
								href={item.href}
								className={cn(
									"flex flex-col items-center gap-2 rounded-sm px-2 py-3 transition-colors",
									isActive
										? "bg-brand/10 text-brand-ink"
										: "text-ink-dim hover:bg-panel-2 hover:text-ink",
								)}
							>
								<item.icon className="h-5 w-5" />
								<span className="font-mono text-[10px] tracking-[0.14em] uppercase">
									{item.label}
								</span>
							</Link>
						);
					})}
				</div>
			</div>

			{/* Nav bar */}
			<nav
				className="fixed bottom-0 left-0 right-0 z-50 border-t border-rule bg-background/90 backdrop-blur-xl backdrop-saturate-[1.4] md:hidden"
				style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
			>
				<div className="flex h-16 items-center justify-around">
					{PRIMARY_ITEMS.map((item) => {
						const isActive = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
						return (
							<Link
								key={item.href}
								href={item.href}
								className={cn(
									"flex flex-col items-center gap-1 px-2 py-1 font-mono text-[10px] tracking-[0.14em] uppercase transition-colors",
									isActive ? "text-ink" : "text-ink-dim",
								)}
							>
								<div className="relative">
									<item.icon className="h-5 w-5" />
									{isActive && (
										<span className="absolute -bottom-1.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-brand shadow-[0_0_6px_var(--brand)]" />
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
							"flex flex-col items-center gap-1 px-2 py-1 font-mono text-[10px] tracking-[0.14em] uppercase transition-colors",
							open || isMoreActive(pathname) ? "text-ink" : "text-ink-dim",
						)}
					>
						<div className="relative">
							{open ? <X className="h-5 w-5" /> : <MoreHorizontal className="h-5 w-5" />}
							{!open && isMoreActive(pathname) && (
								<span className="absolute -bottom-1.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-brand shadow-[0_0_6px_var(--brand)]" />
							)}
						</div>
						More
					</button>
				</div>
			</nav>
		</>
	);
}
