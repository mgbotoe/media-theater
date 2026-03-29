"use client";

import { Children, useEffect, useRef, useState } from "react";

interface StaggerChildrenProps {
	children: React.ReactNode;
	/** Delay between each child in ms (default 80) */
	delayMs?: number;
	className?: string;
}

/**
 * Scroll-triggered stagger animation for child elements.
 * Each child fades up with an increasing delay.
 * Respects prefers-reduced-motion.
 */
export function StaggerChildren({ children, delayMs = 80, className }: StaggerChildrenProps) {
	const ref = useRef<HTMLDivElement>(null);
	const [visible, setVisible] = useState(false);

	useEffect(() => {
		const el = ref.current;
		if (!el) return;

		if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
			setVisible(true);
			return;
		}

		const observer = new IntersectionObserver(
			([entry]) => {
				if (entry.isIntersecting) {
					setVisible(true);
					observer.unobserve(el);
				}
			},
			{ threshold: 0.1, rootMargin: "0px 0px -40px 0px" },
		);

		observer.observe(el);
		return () => observer.disconnect();
	}, []);

	return (
		<div ref={ref} className={className}>
			{Children.map(children, (child, i) => (
				<div
					style={{
						opacity: visible ? 1 : 0,
						transform: visible ? "translateY(0)" : "translateY(8px)",
						transition: `opacity 0.4s ease-out ${visible ? i * delayMs : 0}ms, transform 0.4s ease-out ${visible ? i * delayMs : 0}ms`,
					}}
				>
					{child}
				</div>
			))}
		</div>
	);
}
