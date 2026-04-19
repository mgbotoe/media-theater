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
		<div className="mx-auto flex max-w-[1400px] items-center px-4 pt-6 md:px-12">
			{CONTENT_FILTERS.map((f, i) => (
				<button
					key={f.value}
					type="button"
					onClick={() => onChange(f.value)}
					className={`border px-3.5 py-2 font-mono text-[10px] tracking-[0.2em] uppercase transition-all ${
						filter === f.value
							? "border-brand bg-brand text-background"
							: "border-rule bg-transparent text-ink-dim hover:border-ink-dim hover:text-ink"
					} ${i > 0 ? "-ml-px" : ""}`}
				>
					{f.label}
				</button>
			))}
		</div>
	);
}
