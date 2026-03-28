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
			<p className="mb-2 text-xs font-semibold uppercase tracking-wider text-text-muted">{label}</p>
			<div className="flex flex-wrap gap-2.5">
				{providers.map((p) => (
					<div
						key={p.provider_name}
						className="flex items-center gap-2 rounded-[10px] border border-border bg-surface px-4 py-2 text-[13px] font-medium text-text-secondary transition-all duration-200 hover:-translate-y-0.5 hover:border-white/10"
					>
						<div
							className="h-2 w-2 rounded-full"
							style={{ background: getProviderColor(p.provider_name) }}
						/>
						<Image
							src={tmdbProfileUrl(p.logo_path, "sm")!}
							alt={p.provider_name}
							width={20}
							height={20}
							className="rounded"
						/>
						{p.provider_name}
					</div>
				))}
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
