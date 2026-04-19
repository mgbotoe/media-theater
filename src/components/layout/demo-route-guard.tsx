"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { isDemoMode } from "@/lib/demo";

/**
 * Keeps the URL bar prefixed with `/share` while demo mode is active.
 *
 * Next.js rewrites map /share/:path* → /:path* server-side, so when Dina
 * sends `/share/stats` the viewer sees the /stats page content AND demo
 * mode activates. But clicking an internal <Link href="/title/123"> pushes
 * bare `/title/123` into the URL bar — sessionStorage keeps demo on, but
 * any URL the viewer copies from there won't carry the share prefix and
 * won't demo-mode for a recipient.
 *
 * This component watches pathname changes and, when demo mode is on but
 * the URL bar lacks the /share prefix, uses history.replaceState to put
 * it back. Pure cosmetic — doesn't trigger navigation or re-fetch. Next's
 * internal router state keeps using the bare pathname.
 */
export function DemoRouteGuard() {
	const pathname = usePathname();

	useEffect(() => {
		if (!isDemoMode()) return;
		if (typeof window === "undefined") return;
		const { pathname: current, search, hash } = window.location;
		if (current.startsWith("/share")) return;
		const prefixed = `/share${pathname}${search}${hash}`;
		try {
			window.history.replaceState(null, "", prefixed);
		} catch {
			// ignore — non-fatal
		}
	}, [pathname]);

	return null;
}
