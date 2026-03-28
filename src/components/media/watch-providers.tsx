import Image from "next/image";
import { tmdbProfileUrl } from "@/lib/constants";
import type { TmdbRegionProviders } from "@/types/tmdb";

interface WatchProvidersProps {
	providers: TmdbRegionProviders | null;
	className?: string;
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
			<p className="mb-2 text-xs font-medium uppercase tracking-wider text-text-muted">{label}</p>
			<div className="flex flex-wrap gap-2">
				{providers.map((p) => (
					<div
						key={p.provider_name}
						className="group flex items-center gap-2 rounded-lg border border-border bg-surface-raised px-3 py-1.5 transition-colors hover:border-border-hover"
					>
						<Image
							src={tmdbProfileUrl(p.logo_path, "sm")!}
							alt={p.provider_name}
							width={24}
							height={24}
							className="rounded"
						/>
						<span className="text-sm font-medium text-text-primary">{p.provider_name}</span>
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
		<section className={className}>
			<h2 className="mb-3 font-heading text-xl font-bold text-text-primary">Where to Watch</h2>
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
		</section>
	);
}
