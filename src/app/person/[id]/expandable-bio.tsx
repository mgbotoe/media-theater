"use client";

import { useState } from "react";

interface ExpandableBioProps {
	text: string;
}

export function ExpandableBio({ text }: ExpandableBioProps) {
	const [expanded, setExpanded] = useState(false);
	const isLong = text.length > 300;

	return (
		<div className="mt-6 max-w-[60ch]">
			<p
				className={`font-serif text-[15px] leading-[1.75] text-ink-dim transition-all duration-300 md:text-base ${
					!expanded && isLong ? "line-clamp-4" : ""
				}`}
			>
				{text}
			</p>
			{isLong && (
				<button
					type="button"
					onClick={() => setExpanded(!expanded)}
					className="mt-3 font-mono text-[10px] tracking-[0.2em] text-ink-faint uppercase transition-colors hover:text-brand-ink"
				>
					{expanded ? "Show less ↑" : "Read more ↓"}
				</button>
			)}
		</div>
	);
}
