import { STREAMING_SERVICES } from "@/lib/constants";
import type { StreamingService } from "@/types/media";

interface StreamingBadgeProps {
	streams: StreamingService[];
}

export function StreamingBadges({ streams }: StreamingBadgeProps) {
	if (streams.length === 0) return null;

	return (
		<div className="flex flex-wrap gap-2">
			{streams.map((stream) => {
				const service = STREAMING_SERVICES[stream.name.toLowerCase()];
				const color = service?.color;

				return (
					<span
						key={stream.id}
						className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors"
						style={
							color
								? {
										borderColor: `${color}40`,
										backgroundColor: `${color}15`,
										color,
									}
								: undefined
						}
					>
						{color && <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />}
						{service?.name ?? stream.name}
					</span>
				);
			})}
		</div>
	);
}
