"use client";

import { useEffect, useRef, useState } from "react";

interface AnimatedCounterProps {
	value: number;
	/** Animation duration in ms (default 1200) */
	duration?: number;
	/** Stagger delay in ms (default 0) */
	delay?: number;
	/** Suffix appended after number (e.g. "h", "%") */
	suffix?: string;
	/** Format with locale separators (default true) */
	localeFormat?: boolean;
	className?: string;
}

/**
 * Scroll-triggered count-up animation.
 * Uses IntersectionObserver + requestAnimationFrame.
 * Respects prefers-reduced-motion.
 */
export function AnimatedCounter({
	value,
	duration = 1200,
	delay = 0,
	suffix = "",
	localeFormat = true,
	className,
}: AnimatedCounterProps) {
	const ref = useRef<HTMLSpanElement>(null);
	const [display, setDisplay] = useState<string>(format(0));
	const hasAnimated = useRef(false);

	function format(n: number): string {
		const rounded = Math.round(n);
		const formatted = localeFormat ? rounded.toLocaleString() : String(rounded);
		return formatted + suffix;
	}

	useEffect(() => {
		const el = ref.current;
		if (!el || hasAnimated.current) return;

		// Reduced motion: show final value immediately
		if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
			setDisplay(format(value));
			hasAnimated.current = true;
			return;
		}

		const observer = new IntersectionObserver(
			([entry]) => {
				if (!entry.isIntersecting || hasAnimated.current) return;
				hasAnimated.current = true;
				observer.unobserve(el);

				const timeout = setTimeout(() => {
					const start = performance.now();
					function tick(now: number) {
						const elapsed = now - start;
						const progress = Math.min(elapsed / duration, 1);
						// Ease-out quad: t * (2 - t)
						const eased = progress * (2 - progress);
						setDisplay(format(eased * value));
						if (progress < 1) requestAnimationFrame(tick);
					}
					requestAnimationFrame(tick);
				}, delay);

				return () => clearTimeout(timeout);
			},
			{ threshold: 0.3 },
		);

		observer.observe(el);
		return () => observer.disconnect();
	}, [value, duration, delay]);

	return (
		<span ref={ref} className={className}>
			{display}
		</span>
	);
}
