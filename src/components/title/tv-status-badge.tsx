const TV_STATUS_CONFIG: Record<string, { label: string; color: string }> = {
	"Returning Series": { label: "Returning", color: "#00e054" },
	Ended: { label: "Ended", color: "#888" },
	Canceled: { label: "Canceled", color: "#fa320a" },
	"In Production": { label: "In Production", color: "#f5c518" },
	Planned: { label: "Planned", color: "#2e51a2" },
	Pilot: { label: "Pilot", color: "#fc3" },
};

export function TvStatusBadge({ status }: { status: string }) {
	const config = TV_STATUS_CONFIG[status] ?? { label: status, color: "#888" };
	return (
		<span
			className="rounded border px-2 py-0.5 text-[11px] font-semibold"
			style={{
				borderColor: `${config.color}40`,
				color: config.color,
			}}
		>
			{config.label}
		</span>
	);
}
