"use client";

import { useEffect, useState } from "react";

export function StatsScrollProgress({ color = "var(--accent-purple)" }: { color?: string }) {
	const [progress, setProgress] = useState(0);

	useEffect(() => {
		let rafId: number;
		function onScroll() {
			cancelAnimationFrame(rafId);
			rafId = requestAnimationFrame(() => {
				const scrollTop = window.scrollY;
				const docHeight = document.documentElement.scrollHeight - window.innerHeight;
				if (docHeight <= 0) return;
				setProgress(Math.min(100, (scrollTop / docHeight) * 100));
			});
		}

		window.addEventListener("scroll", onScroll, { passive: true });
		return () => {
			window.removeEventListener("scroll", onScroll);
			cancelAnimationFrame(rafId);
		};
	}, []);

	if (progress < 1) return null;

	return (
		<div className="fixed top-14 right-0 left-0 z-[90] h-[2px] bg-transparent">
			<div
				className="h-full transition-[width] duration-100"
				style={{ width: `${progress}%`, background: color }}
			/>
		</div>
	);
}
