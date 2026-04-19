import Image from "next/image";
import Link from "next/link";

export interface CollaboratorPick {
	personId: number;
	name: string;
	profilePath: string | null;
	role: string;
	sharedCount: number;
}

interface CollaboratorsProps {
	picks: CollaboratorPick[];
	sectionNumber: string;
}

/**
 * Editorial "The Company Kept" section — people who show up in multiple
 * of this person's films. Pure server component; data is pre-aggregated in page.tsx.
 */
export function Collaborators({ picks, sectionNumber }: CollaboratorsProps) {
	if (picks.length === 0) return null;

	return (
		<div className="mt-14 border-t border-rule pt-8">
			<div className="mb-6 flex items-baseline gap-2 font-mono text-[10px] tracking-[0.2em] text-ink-faint uppercase">
				<span className="text-brand-ink">/{sectionNumber}/</span>
				<span>The Company Kept</span>
				<span className="ml-auto text-ink-faint">
					{picks.length} collaborator{picks.length === 1 ? "" : "s"}
				</span>
			</div>

			<div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5 md:gap-5">
				{picks.map((p) => (
					<Link
						key={p.personId}
						href={`/person/${p.personId}`}
						className="group flex items-center gap-3 border border-rule bg-panel px-3 py-3 transition-all hover:border-brand hover:bg-panel-2"
					>
						<div className="relative h-12 w-12 flex-shrink-0 overflow-hidden rounded-full border border-rule bg-panel-2">
							{p.profilePath ? (
								<Image
									src={`https://image.tmdb.org/t/p/w185${p.profilePath}`}
									alt={p.name}
									fill
									sizes="48px"
									className="object-cover grayscale-[0.25] transition-all duration-300 group-hover:grayscale-0"
								/>
							) : (
								<div className="flex h-full w-full items-center justify-center font-serif text-sm text-ink-faint">
									{p.name
										.split(" ")
										.map((w) => w[0])
										.slice(0, 2)
										.join("")}
								</div>
							)}
						</div>
						<div className="min-w-0">
							<div className="truncate font-serif text-sm font-medium leading-tight text-ink group-hover:text-brand-ink">
								{p.name}
							</div>
							<div className="mt-0.5 flex items-center gap-1.5 font-mono text-[9px] tracking-[0.18em] text-ink-faint uppercase">
								<span>{p.role}</span>
								<span className="text-ink-whisper">·</span>
								<span className="text-brand-ink">{p.sharedCount}×</span>
							</div>
						</div>
					</Link>
				))}
			</div>
		</div>
	);
}
