"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";

interface ExpandableBioProps {
	text: string;
}

export function ExpandableBio({ text }: ExpandableBioProps) {
	const [expanded, setExpanded] = useState(false);
	const isLong = text.length > 300;

	return (
		<div className="mt-4 max-w-3xl rounded-2xl border border-white/[0.06] bg-white/[0.03] px-5 py-4 backdrop-blur-sm md:mx-0">
			<p
				className={`text-sm leading-[1.75] text-text-secondary transition-all duration-300 ${
					!expanded && isLong ? "line-clamp-3" : ""
				}`}
			>
				{text}
			</p>
			{isLong && (
				<button
					type="button"
					onClick={() => setExpanded(!expanded)}
					className="mt-2 flex items-center gap-1 text-xs font-medium text-accent-purple transition-colors hover:text-accent-purple/80"
				>
					<ChevronDown
						className={`h-3.5 w-3.5 transition-transform duration-300 ${expanded ? "rotate-180" : ""}`}
					/>
					{expanded ? "Show less" : "Read more"}
				</button>
			)}
		</div>
	);
}
