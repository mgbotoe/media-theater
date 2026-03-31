"use client";

import { Check, Settings, Share2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useState } from "react";

import { cn } from "@/lib/utils";
import { ThemeToggle } from "./theme-toggle";

const NAV_LINKS = [
	{ href: "/", label: "Home" },
	{ href: "/search", label: "Search" },
	{ href: "/platforms", label: "Platforms" },
	{ href: "/watchlist", label: "Watchlist" },
	{ href: "/calendar", label: "Calendar" },
	{ href: "/anime-calendar", label: "Anime" },
	{ href: "/mood", label: "Mood" },
	{ href: "/vote", label: "Vote Night" },
	{ href: "/stats", label: "Stats" },
] as const;

export function NavBar() {
	const pathname = usePathname();

	return (
		<nav
			className="fixed top-0 left-0 right-0 z-[100] flex h-14 items-center gap-2 border-b px-4 backdrop-blur-[24px] backdrop-saturate-[1.4] md:px-10"
			style={{ background: "var(--nav-bg)", borderColor: "var(--nav-border)" }}
		>
			{/* Logo */}
			<Link
				href="/"
				className="mr-6 flex items-center gap-2 font-heading text-lg font-bold text-text-primary"
			>
				<Image src="/icon-32.png" alt="" width={28} height={28} className="rounded-md" />
				CineVault
			</Link>

			{/* Nav links — text only, no icons */}
			<div className="hidden items-center gap-1 md:flex">
				{NAV_LINKS.map((link) => {
					const isActive = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
					return (
						<Link
							key={link.href}
							href={link.href}
							className={cn(
								"relative rounded-lg px-3.5 py-1.5 text-[13px] font-medium transition-all duration-250",
								isActive
									? "bg-white/[0.06] text-text-primary"
									: "text-text-muted hover:bg-white/[0.04] hover:text-text-primary",
							)}
						>
							{link.label}
							{isActive && (
								<span className="absolute -bottom-[7px] left-1/2 h-0.5 w-4 -translate-x-1/2 rounded-full bg-accent-red shadow-[0_0_8px_var(--accent-red-glow)]" />
							)}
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
				className="relative flex h-[34px] w-[34px] items-center justify-center rounded-lg border border-border text-text-muted transition-all duration-200 before:absolute before:inset-[-5px] before:content-[''] hover:border-white/10 hover:text-text-primary"
				aria-label="Settings"
			>
				<Settings className="h-3.5 w-3.5" />
			</Link>
			<ThemeToggle />
		</nav>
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
			className="relative flex h-[34px] w-[34px] items-center justify-center rounded-lg border border-border text-text-muted transition-all duration-200 before:absolute before:inset-[-5px] before:content-[''] hover:border-accent-teal/30 hover:text-accent-teal"
			aria-label="Share"
		>
			{copied ? (
				<Check className="h-3.5 w-3.5 text-accent-teal" />
			) : (
				<Share2 className="h-3.5 w-3.5" />
			)}
		</button>
	);
}
