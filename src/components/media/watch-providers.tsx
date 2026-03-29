import Image from "next/image";
import { STREAMING_SERVICES, tmdbProfileUrl } from "@/lib/constants";
import type { TmdbRegionProviders } from "@/types/tmdb";

interface WatchProvidersProps {
	providers: TmdbRegionProviders | null;
	className?: string;
}

/** Get a brand color for known providers, fallback to muted */
function getProviderColor(name: string): string {
	const lower = name.toLowerCase();
	for (const [key, val] of Object.entries(STREAMING_SERVICES)) {
		if (lower.includes(key)) return val.color;
	}
	return "var(--text-muted)";
}

function ProviderRow({
	label,
	providers,
}: {
	label: string;
	providers: { provider_name: string; logo_path: string }[];
}) {
	if (providers.length === 0) return null;

	return (
		<div>
			<p className="mb-2 text-xs font-semibold uppercase tracking-wider text-text-muted">
				{label}
			</p>
			<div className="flex flex-wrap gap-2">
				{providers.map((p) => {
					const color = getProviderColor(p.provider_name);
					return (
						<div
							key={p.provider_name}
							className="group/prov relative flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-surface transition-all duration-200 hover:-translate-y-0.5 hover:border-white/15 hover:shadow-lg sm:h-14 sm:w-14"
							title={p.provider_name}
						>
							<Image
								src={tmdbProfileUrl(p.logo_path, "sm")!}
								alt={p.provider_name}
								width={32}
								height={32}
								className="rounded-lg sm:h-9 sm:w-9"
							/>
							{/* Color accent line */}
							<div
								className="absolute bottom-0 left-1/2 h-[2px] w-5 -translate-x-1/2 rounded-full opacity-60 transition-opacity group-hover/prov:opacity-100"
								style={{ background: color }}
							/>
							{/* Tooltip on hover */}
							<div className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-[rgba(10,10,22,0.95)] px-2.5 py-1 text-[11px] font-medium text-text-secondary opacity-0 shadow-lg backdrop-blur-sm transition-opacity duration-150 group-hover/prov:opacity-100">
								{p.provider_name}
							</div>
						</div>
					);
				})}
			</div>
		</div>
	);
}

export function WatchProviders({ providers, className }: WatchProvidersProps) {
	if (!providers) return null;

	const hasAny =
		(providers.flatrate?.length ?? 0) > 0 ||
		(providers.rent?.length ?? 0) > 0 ||
		(providers.buy?.length ?? 0) > 0 ||
		(providers.free?.length ?? 0) > 0;

	if (!hasAny) return null;

	return (
		<div className={className}>
			<div className="space-y-4">
				<ProviderRow label="Stream" providers={providers.flatrate || []} />
				<ProviderRow label="Free" providers={providers.free || []} />
				<ProviderRow label="Rent" providers={providers.rent || []} />
				<ProviderRow label="Buy" providers={providers.buy || []} />
			</div>
			{providers.link && (
				<a
					href={providers.link}
					target="_blank"
					rel="noopener noreferrer"
					className="mt-3 inline-block text-xs text-text-muted hover:text-accent-teal"
				>
					Powered by JustWatch
				</a>
			)}
		</div>
	);
}
