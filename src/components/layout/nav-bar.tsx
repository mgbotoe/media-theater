"use client";

import { Check, Eye, Settings, Share2, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { useAuth } from "@/lib/hooks/use-auth";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "./theme-toggle";

const NAV_LINKS = [
	{ href: "/", label: "Home" },
	{ href: "/search", label: "Search" },
	{ href: "/platforms", label: "Theaters" },
	{ href: "/watchlist", label: "Watchlist" },
	{ href: "/calendar", label: "Calendar" },
	{ href: "/mood", label: "Mood" },
	{ href: "/vote", label: "Vote" },
	{ href: "/stats", label: "Stats" },
] as const;

export function NavBar() {
	const pathname = usePathname();
	const { isDemo, logout } = useAuth();

	// When demo banner is up, nav sits below it and the main content column
	// gets pushed down by the banner's height. CSS var drives both so the
	// offset stays in sync if we ever change banner height.
	useEffect(() => {
		if (typeof document === "undefined") return;
		document.documentElement.style.setProperty("--demo-offset", isDemo ? "36px" : "0px");
	}, [isDemo]);

	return (
		<>
		{isDemo && <DemoBanner onExit={logout} />}
		<nav
			className="fixed left-0 right-0 z-[100] flex h-14 items-center gap-6 border-b px-4 backdrop-blur-[24px] backdrop-saturate-[1.4] md:px-8"
			style={{
				top: "var(--demo-offset, 0px)",
				background: "var(--nav-bg)",
				borderColor: "var(--nav-border)",
			}}
		>
			{/* Logo — italic wordmark */}
			<Link
				href="/"
				className="flex items-baseline gap-2 font-serif text-[19px] font-medium tracking-[-0.01em] text-ink"
			>
				<Image src="/icon-32.png" alt="" width={24} height={24} className="rounded" />
				<span>
					Cine<em className="not-italic text-brand italic">Vault</em>
				</span>
				<span className="ml-1 hidden font-mono text-[9px] tracking-[0.3em] text-ink-faint uppercase md:inline">
					Est · '26
				</span>
			</Link>

			{/* Nav links — mono uppercase, ember underline on active */}
			<div className="hidden items-center gap-6 md:flex">
				{NAV_LINKS.map((link) => {
					const isActive = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
					return (
						<Link
							key={link.href}
							href={link.href}
							className={cn(
								"relative py-1.5 font-mono text-[11px] tracking-[0.18em] uppercase transition-colors duration-200",
								isActive ? "text-ink" : "text-ink-dim hover:text-ink",
							)}
						>
							{link.label}
							{isActive && <span className="absolute -bottom-[1px] left-0 right-0 h-px bg-brand" />}
						</Link>
					);
				})}
			</div>

			{/* Spacer */}
			<div className="flex-1" />

			{/* Right side */}
			<ShareButton />
			<Link
				href="/settings"
				className="relative flex h-[34px] w-[34px] items-center justify-center rounded-sm border border-rule text-ink-dim transition-all duration-200 hover:border-ink-dim hover:text-ink"
				aria-label="Settings"
			>
				<Settings className="h-3.5 w-3.5" />
			</Link>
			<ThemeToggle />
		</nav>
		</>
	);
}

function DemoBanner({ onExit }: { onExit: () => void }) {
	const [mounted, setMounted] = useState(false);
	useEffect(() => setMounted(true), []);
	if (!mounted) return null;
	return (
		<div className="fixed top-0 right-0 left-0 z-[120] flex h-9 items-center justify-between gap-4 border-b border-brand bg-brand px-4 font-mono text-[11px] tracking-[0.18em] text-background uppercase md:px-8">
			<div className="flex items-center gap-2.5">
				<Eye className="h-3.5 w-3.5" />
				<span>Shared view · Madina&apos;s CineVault · read-only</span>
			</div>
			<button
				type="button"
				onClick={onExit}
				className="flex items-center gap-1.5 rounded-sm border border-background/40 px-2.5 py-1 transition-colors hover:bg-background/10"
				aria-label="Exit to your own account"
			>
				<X className="h-3 w-3" />
				Exit
			</button>
		</div>
	);
}

function ShareButton() {
	const [copied, setCopied] = useState(false);
	const pathname = usePathname();

	const handleShare = useCallback(async () => {
		const url = `${window.location.origin}${pathname}`;

		if (navigator.share) {
			try {
				await navigator.share({ title: "CineVault", url });
				return;
			} catch {
				// User cancelled or share API failed — fall back to clipboard
			}
		}

		try {
			await navigator.clipboard.writeText(url);
			setCopied(true);
			setTimeout(() => setCopied(false), 2000);
		} catch {
			// clipboard failed
		}
	}, [pathname]);

	return (
		<button
			type="button"
			onClick={handleShare}
			className="relative flex h-[34px] w-[34px] items-center justify-center rounded-sm border border-rule text-ink-dim transition-all duration-200 hover:border-live/50 hover:text-live"
			aria-label="Share"
		>
			{copied ? <Check className="h-3.5 w-3.5 text-live" /> : <Share2 className="h-3.5 w-3.5" />}
		</button>
	);
}
