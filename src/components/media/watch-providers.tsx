import Image from "next/image";
import { tmdbProfileUrl } from "@/lib/constants";
import type { TmdbRegionProviders } from "@/types/tmdb";

interface WatchProvidersProps {
	providers: TmdbRegionProviders | null;
	className?: string;
}

type ModeKey = "stream" | "free" | "rent" | "buy";
const MODE_LABEL: Record<ModeKey, string> = {
	stream: "Stream",
	free: "Free",
	rent: "Rent",
	buy: "Buy",
};
const MODE_ORDER: ModeKey[] = ["stream", "free", "rent", "buy"];

interface ProviderChip {
	provider_name: string;
	logo_path: string;
	mode: ModeKey;
}

/**
 * Compact, editorial provider row — single flex-wrap line with each provider
 * as a logo tile + mono mode tag (STREAM/FREE/RENT/BUY) underneath.
 * Deduped across modes (priority stream > free > rent > buy) so a provider
 * that appears in multiple categories only renders once, in its primary mode.
 */
export function WatchProviders({ providers, className }: WatchProvidersProps) {
	if (!providers) return null;

	const all: ProviderChip[] = [];
	const seen = new Set<string>();

	for (const mode of MODE_ORDER) {
		const key =
			mode === "stream" ? "flatrate" : mode === "free" ? "free" : mode === "rent" ? "rent" : "buy";
		for (const p of providers[key] ?? []) {
			if (seen.has(p.provider_name)) continue;
			seen.add(p.provider_name);
			all.push({
				provider_name: p.provider_name,
				logo_path: p.logo_path,
				mode,
			});
		}
	}

	if (all.length === 0) return null;

	return (
		<div className={className}>
			<div className="flex flex-wrap gap-3">
				{all.map((p) => (
					<div key={p.provider_name} className="group/prov flex w-[56px] flex-col items-center">
						<div
							className="relative h-12 w-12 overflow-hidden border border-rule bg-panel transition-all group-hover/prov:border-brand"
							title={p.provider_name}
						>
							<Image
								src={tmdbProfileUrl(p.logo_path, "sm") || ""}
								alt={p.provider_name}
								fill
								sizes="48px"
								className="object-cover"
							/>
						</div>
						<span
							className={`mt-1.5 font-mono text-[8px] tracking-[0.16em] uppercase ${
								p.mode === "stream"
									? "text-brand-ink"
									: p.mode === "free"
										? "text-ink"
										: "text-ink-faint"
							}`}
						>
							{MODE_LABEL[p.mode]}
						</span>
					</div>
				))}
			</div>

			{providers.link && (
				<a
					href={providers.link}
					target="_blank"
					rel="noopener noreferrer"
					className="mt-4 inline-block font-mono text-[10px] tracking-[0.2em] text-ink-faint uppercase transition-colors hover:text-brand-ink"
				>
					Powered by JustWatch ↗
				</a>
			)}
		</div>
	);
}
