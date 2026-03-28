"use client";

import { useEffect, useRef, useState } from "react";

interface AnimateInProps {
	children: React.ReactNode;
	className?: string;
	delay?: number;
}

/**
 * Scroll-triggered entrance animation.
 * Fades up content when it enters the viewport.
 */
export function AnimateIn({ children, className = "", delay = 0 }: AnimateInProps) {
	const ref = useRef<HTMLDivElement>(null);
	const [visible, setVisible] = useState(false);

	useEffect(() => {
		const el = ref.current;
		if (!el) return;

		// Check if prefers-reduced-motion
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
		<div
			ref={ref}
			className={className}
			style={{
				opacity: visible ? 1 : 0,
				transform: visible ? "translateY(0)" : "translateY(20px)",
				transition: `opacity 0.6s ease-out ${delay}s, transform 0.6s ease-out ${delay}s`,
			}}
		>
			{children}
		</div>
	);
}
