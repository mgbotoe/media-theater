"use client";

export type ContentFilter = "all" | "movies" | "tv";

const CONTENT_FILTERS: { value: ContentFilter; label: string }[] = [
	{ value: "all", label: "All" },
	{ value: "movies", label: "Movies" },
	{ value: "tv", label: "TV Shows" },
];

interface ContentFilterToggleProps {
	filter: ContentFilter;
	onChange: (filter: ContentFilter) => void;
}

export function ContentFilterToggle({ filter, onChange }: ContentFilterToggleProps) {
	return (
		<div className="mx-auto flex max-w-[1400px] items-center gap-1.5 px-4 pt-6 md:px-12">
			{CONTENT_FILTERS.map((f) => (
				<button
					key={f.value}
					type="button"
					onClick={() => onChange(f.value)}
					className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-200 ${
						filter === f.value
							? "bg-accent-purple text-white shadow-[0_0_12px_var(--accent-purple-glow)]"
							: "border border-white/[0.06] bg-white/[0.04] text-text-muted hover:bg-white/[0.08] hover:text-text-primary"
					}`}
				>
					{f.label}
				</button>
			))}
		</div>
	);
}
