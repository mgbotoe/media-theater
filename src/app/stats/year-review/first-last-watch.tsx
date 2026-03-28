import { Film } from "lucide-react";
import Image from "next/image";
import { tmdbPosterUrl } from "@/lib/constants";
import type { WatchItem } from "./types";

interface FirstLastWatchProps {
	firstWatch: WatchItem | null;
	lastWatch: WatchItem | null;
}

function WatchCard({
	item,
	label,
	accentColor,
}: {
	item: WatchItem | null;
	label: string;
	accentColor: string;
}) {
	if (!item) return null;

	const posterUrl = tmdbPosterUrl(item.posterPath, "sm");
	const dateStr = new Date(item.watchedAt).toLocaleDateString("en-US", {
		month: "short",
		day: "numeric",
	});

	return (
		<div
			className="flex gap-4 rounded-2xl border border-border bg-surface p-4"
			style={{ borderLeftColor: accentColor, borderLeftWidth: "3px" }}
		>
			{posterUrl ? (
				<Image
					src={posterUrl}
					alt={item.title}
					width={64}
					height={96}
					className="h-24 w-16 rounded-lg object-cover"
				/>
			) : (
				<div className="flex h-24 w-16 items-center justify-center rounded-lg bg-surface-raised">
					<Film className="h-6 w-6 text-text-muted" />
				</div>
			)}
			<div className="flex flex-col justify-center">
				<p className="text-xs font-bold uppercase tracking-wider" style={{ color: accentColor }}>
					{label}
				</p>
				<p className="font-heading text-sm font-bold text-text-primary">{item.title}</p>
				<p className="text-xs text-text-muted">{dateStr}</p>
				{item.rating && <span className="mt-1 text-lg">{item.rating}</span>}
			</div>
		</div>
	);
}

export function FirstLastWatch({ firstWatch, lastWatch }: FirstLastWatchProps) {
	if (!firstWatch && !lastWatch) return null;

	return (
		<section>
			<h3 className="mb-3 font-heading text-sm font-bold uppercase tracking-wider text-text-primary">
				Bookends
			</h3>
			<div className="grid gap-4 sm:grid-cols-2">
				<WatchCard item={firstWatch} label="First Watch" accentColor="#14B8A6" />
				<WatchCard item={lastWatch} label="Last Watch" accentColor="#F59E0B" />
			</div>
		</section>
	);
}
