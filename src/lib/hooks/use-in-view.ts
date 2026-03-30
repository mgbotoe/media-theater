import { type RefObject, useEffect, useState } from "react";

/**
 * Returns `true` once the referenced element scrolls into the viewport.
 * Respects `prefers-reduced-motion` (immediately visible).
 * Fires once — does not toggle back to false.
 */
export function useInView(
	ref: RefObject<Element | null>,
	options?: IntersectionObserverInit,
): boolean {
	const [visible, setVisible] = useState(false);

	useEffect(() => {
		const el = ref.current;
		if (!el) return;

		if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
			setVisible(true);
			return;
		}

		const observer = new IntersectionObserver(([entry]) => {
			if (entry.isIntersecting) {
				setVisible(true);
				observer.unobserve(el);
			}
		}, options);

		observer.observe(el);
		return () => observer.disconnect();
	}, []); // eslint-disable-line react-hooks/exhaustive-deps -- options is static per callsite

	return visible;
}
