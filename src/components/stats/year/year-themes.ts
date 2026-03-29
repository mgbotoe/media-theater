/** Each year gets a unique accent color */
const YEAR_THEMES: Record<number, { accent: string; glow: string }> = {
	2020: { accent: "#e63946", glow: "rgba(230,57,70,0.25)" },
	2021: { accent: "#2a9d8f", glow: "rgba(42,157,143,0.25)" },
	2022: { accent: "#e0922e", glow: "rgba(224,146,46,0.25)" },
	2023: { accent: "#a855f7", glow: "rgba(168,85,247,0.25)" },
	2024: { accent: "#f59e0b", glow: "rgba(245,158,11,0.25)" },
	2025: { accent: "#34d1bf", glow: "rgba(52,209,191,0.25)" },
	2026: { accent: "#ec4899", glow: "rgba(236,72,153,0.25)" },
	2027: { accent: "#3b82f6", glow: "rgba(59,130,246,0.25)" },
};

export function getYearTheme(year: number) {
	return YEAR_THEMES[year] ?? { accent: "#a855f7", glow: "rgba(168,85,247,0.25)" };
}
