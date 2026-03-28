"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export function RouteProgress() {
	const pathname = usePathname();
	const [loading, setLoading] = useState(false);
	const [progress, setProgress] = useState(0);

	// biome-ignore lint/correctness/useExhaustiveDependencies: reset on route change
	useEffect(() => {
		setLoading(false);
		setProgress(0);
	}, [pathname]);

	useEffect(() => {
		// Intercept link clicks to show progress
		function handleClick(e: MouseEvent) {
			const target = (e.target as HTMLElement).closest("a");
			if (!target) return;

			const href = target.getAttribute("href");
			if (!href || href.startsWith("#") || href.startsWith("http")) return;
			if (href === pathname) return;

			setLoading(true);
			setProgress(20);
		}

		document.addEventListener("click", handleClick, true);
		return () => document.removeEventListener("click", handleClick, true);
	}, [pathname]);

	useEffect(() => {
		if (!loading) return;

		const timer = setInterval(() => {
			setProgress((p) => {
				if (p >= 90) return p;
				return p + Math.random() * 15;
			});
		}, 300);

		return () => clearInterval(timer);
	}, [loading]);

	if (!loading) return null;

	return (
		<div className="fixed top-0 left-0 right-0 z-[100] h-0.5">
			<div
				className="h-full bg-accent-red transition-all duration-300 ease-out"
				style={{ width: `${Math.min(progress, 95)}%` }}
			/>
		</div>
	);
}
