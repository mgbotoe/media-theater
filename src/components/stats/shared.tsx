import { AnimatedCounter } from "@/components/ui/animated-counter";

/**
 * Editorial section label — mono uppercase eyebrow. Used across the 11 stats
 * subsections (decades, directors, heatmap, etc.). Legacy `color` prop is
 * accepted but ignored under the one-brand-one-signal system; eyebrows stay
 * in ink-faint for consistency. If a genre-tint style color is truly needed,
 * pass it via className in the call site.
 */
export function SectionLabel({ label, color }: { label: string; color?: string }) {
	// Color prop kept for back-compat (year-themes pipes accent); ignored visually.
	void color;
	return (
		<p className="font-mono text-[11px] tracking-[0.2em] text-ink-faint uppercase">{label}</p>
	);
}

/**
 * Editorial stat pill — rule-bordered panel with mono/serif hybrid. Used in
 * the stats hero as quiet metric chips. Legacy `color` enum is accepted but
 * visually neutralized — brand ember is the only emphasis color.
 */
export function StatPill({
	icon,
	value,
	label,
	color,
	animateDelay,
}: {
	icon: React.ReactNode;
	value: number;
	label: string;
	/** Legacy — accepted for back-compat, visually ignored. */
	color?: "red" | "gold" | "teal" | "purple";
	animateDelay?: number;
}) {
	void color;
	return (
		<div className="inline-flex items-center gap-2.5 rounded-sm border border-rule bg-panel px-4 py-2 text-ink">
			<span className="text-ink-dim">{icon}</span>
			<span className="font-serif text-base font-medium tabular-nums">
				<AnimatedCounter value={value} delay={animateDelay} duration={800} />
			</span>
			<span className="font-mono text-[10px] tracking-[0.14em] text-ink-faint uppercase">
				{label}
			</span>
		</div>
	);
}

/**
 * Editorial glass card — rule-bordered panel with mono label + Fraunces value.
 * Used in stats-patterns for peak hour / peak day / streak.
 */
export function GlassCard({
	label,
	value,
	sublabel,
	color,
}: {
	label: string;
	value: string;
	sublabel: string;
	/** Legacy — accepted for back-compat, visually ignored. */
	color?: "red" | "gold" | "teal" | "purple";
}) {
	void color;
	return (
		<div className="rounded-sm border border-rule bg-panel p-6 transition-all duration-300 hover:border-ink-dim">
			<p className="font-mono text-[10px] tracking-[0.2em] text-ink-faint uppercase">{label}</p>
			<p className="mt-3 font-serif text-4xl font-medium leading-none tracking-[-0.02em] text-brand-ink tabular-nums">
				{value}
			</p>
			<p className="mt-2 font-mono text-[11px] tracking-[0.14em] text-ink-dim uppercase">
				{sublabel}
			</p>
		</div>
	);
}

export function formatHour(hour: number): string {
	if (hour === 0) return "12 AM";
	if (hour === 12) return "12 PM";
	return hour < 12 ? `${hour} AM` : `${hour - 12} PM`;
}

export function getTimePersonality(hour: number): string {
	if (hour >= 21 || hour < 5) return "Night owl";
	if (hour < 12) return "Early bird";
	if (hour < 17) return "Afternoon viewer";
	return "Evening watcher";
}
