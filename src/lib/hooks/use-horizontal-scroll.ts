"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export function useHorizontalScroll(scrollAmount?: number) {
	const scrollRef = useRef<HTMLDivElement>(null);
	const [canScrollLeft, setCanScrollLeft] = useState(false);
	const [canScrollRight, setCanScrollRight] = useState(false);

	const updateScrollState = useCallback(() => {
		const el = scrollRef.current;
		if (!el) return;
		setCanScrollLeft(el.scrollLeft > 0);
		setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
	}, []);

	useEffect(() => {
		const raf = requestAnimationFrame(updateScrollState);
		const el = scrollRef.current;
		if (!el) return () => cancelAnimationFrame(raf);
		el.addEventListener("scroll", updateScrollState, { passive: true });
		return () => {
			cancelAnimationFrame(raf);
			el.removeEventListener("scroll", updateScrollState);
		};
	}, [updateScrollState]);

	const scroll = useCallback(
		(direction: "left" | "right") => {
			const el = scrollRef.current;
			if (!el) return;
			const amount = scrollAmount ?? el.clientWidth * 0.8;
			el.scrollBy({
				left: direction === "left" ? -amount : amount,
				behavior: "smooth",
			});
		},
		[scrollAmount],
	);

	return { scrollRef, canScrollLeft, canScrollRight, scroll };
}
