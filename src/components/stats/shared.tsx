import { AnimatedCounter } from "@/components/ui/animated-counter";

/** Accent-colored section label used across stats pages */
export function SectionLabel({ label, color }: { label: string; color?: string }) {
	return (
		<p
			className="text-[11px] font-semibold uppercase tracking-[2px]"
			style={color ? { color } : undefined}
		>
			{label}
		</p>
	);
}

/** Pill showing an icon + animated number + label */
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
	color: "red" | "gold" | "teal" | "purple";
	animateDelay?: number;
}) {
	const colors = {
		red: "border-accent-red/30 bg-accent-red/15 text-accent-red",
		gold: "border-accent-gold/30 bg-accent-gold/15 text-accent-gold",
		teal: "border-accent-teal/30 bg-accent-teal/15 text-accent-teal",
		purple: "border-accent-purple/30 bg-accent-purple/15 text-accent-purple",
	};
	return (
		<div
			className={`flex items-center gap-2 rounded-full border px-4 py-2 backdrop-blur-sm ${colors[color]}`}
		>
			{icon}
			<span className="font-heading text-sm font-bold">
				<AnimatedCounter value={value} delay={animateDelay} duration={800} />
			</span>
			<span className="text-xs opacity-70">{label}</span>
		</div>
	);
}

/** Glass card for pattern stats (peak hour, day, streak) */
export function GlassCard({
	label,
	value,
	sublabel,
	color,
}: {
	label: string;
	value: string;
	sublabel: string;
	color: "red" | "gold" | "teal" | "purple";
}) {
	const accent = {
		red: "text-accent-red",
		gold: "text-accent-gold",
		teal: "text-accent-teal",
		purple: "text-accent-purple",
	};
	return (
		<div className="rounded-2xl border border-border bg-surface-secondary p-6 transition-all duration-300 hover:bg-surface-raised">
			<p className={`text-xs font-semibold uppercase tracking-wide ${accent[color]}`}>{label}</p>
			<p className="mt-2 font-heading text-3xl font-bold text-text-primary">{value}</p>
			<p className="mt-1 text-sm text-text-muted">{sublabel}</p>
		</div>
	);
}

export function formatHour(hour: number): string {
	if (hour === 0) return "12 AM";
	if (hour === 12) return "12 PM";
	return hour < 12 ? `${hour} AM` : `${hour - 12} PM`;
}

export function getTimePersonality(hour: number): string {
	if (hour >= 21 || hour < 5) return "Night owl 🦉";
	if (hour < 12) return "Early bird 🌅";
	if (hour < 17) return "Afternoon viewer 🌤️";
	return "Evening watcher 🌙";
}
