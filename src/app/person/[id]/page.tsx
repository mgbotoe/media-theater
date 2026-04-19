import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { tmdbPosterUrl, tmdbProfileUrl } from "@/lib/constants";
import { personCreditToCard, personCrewToCard } from "@/lib/converters";
import {
	getMovieCredits,
	getPersonCombinedCredits,
	getPersonDetails,
	getPersonImages,
	getTvCredits,
} from "@/lib/tmdb";
import { extractYear } from "@/lib/utils";
import type { PersonCredit } from "@/types/media";
import { CareerTimeline } from "./career-timeline";
import { type CollaboratorPick, Collaborators } from "./collaborators";
import { ExpandableBio } from "./expandable-bio";
import { KnownForGrid } from "./known-for-grid";
import { PersonFilmography } from "./person-filmography";
import { PhotoGallery } from "./photo-gallery";
import { PersonLedger } from "./watched-stats";

interface PersonPageProps {
	params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PersonPageProps): Promise<Metadata> {
	const { id } = await params;
	const personId = Number(id);
	if (Number.isNaN(personId)) return { title: "Not Found" };

	try {
		const person = await getPersonDetails(personId);
		const description = person.biography?.slice(0, 160) || `Filmography for ${person.name}`;
		const ogImage = person.profile_path
			? `https://image.tmdb.org/t/p/w780${person.profile_path}`
			: undefined;

		return {
			title: person.name,
			description,
			openGraph: {
				title: person.name,
				description,
				...(ogImage ? { images: [{ url: ogImage, width: 780, height: 1170 }] } : {}),
			},
			twitter: {
				card: "summary_large_image",
				title: person.name,
				description,
				...(ogImage ? { images: [ogImage] } : {}),
			},
		};
	} catch {
		return { title: "Not Found" };
	}
}

function roleToEyebrow(dept: string | undefined): string {
	if (!dept) return "Credits of record";
	const map: Record<string, string> = {
		Directing: "Director of record",
		Acting: "Actor of record",
		Writing: "Writer of record",
		Production: "Producer of record",
		Sound: "Composer of record",
		Editing: "Editor of record",
		Camera: "Cinematographer of record",
	};
	return map[dept] ?? `${dept} of record`;
}

export default async function PersonPage({ params }: PersonPageProps) {
	const { id } = await params;
	const personId = Number(id);
	if (Number.isNaN(personId)) notFound();

	let person: Awaited<ReturnType<typeof getPersonDetails>>;
	let credits: Awaited<ReturnType<typeof getPersonCombinedCredits>>;
	let images: Awaited<ReturnType<typeof getPersonImages>> | null = null;

	try {
		[person, credits, images] = await Promise.all([
			getPersonDetails(personId),
			getPersonCombinedCredits(personId),
			getPersonImages(personId).catch(() => null),
		]);
	} catch {
		notFound();
	}

	const profileUrl = tmdbProfileUrl(person.profile_path, "lg");

	const castCredits = credits.cast
		.sort((a, b) => b.popularity - a.popularity)
		.map(personCreditToCard);

	const crewSeen = new Set<string>();
	const crewCredits = (credits.crew || [])
		.sort((a, b) => b.popularity - a.popularity)
		.filter((c) => {
			const key = `${c.media_type}-${c.id}`;
			if (crewSeen.has(key)) return false;
			crewSeen.add(key);
			return true;
		})
		.map(personCrewToCard);

	const allCreditMap = new Map<string, PersonCredit>();
	for (const c of castCredits) allCreditMap.set(c.id, c);
	for (const c of crewCredits) {
		if (!allCreditMap.has(c.id)) allCreditMap.set(c.id, c);
	}
	const totalCredits = allCreditMap.size;

	// Hero backdrop — use the most popular credit's poster (backdrop_path isn't on
	// the combined credits shape; poster scales fine for blurred bg tint).
	const heroBackdropPath =
		credits.cast.find((c) => c.poster_path)?.poster_path ??
		credits.crew?.find((c) => c.poster_path)?.poster_path ??
		null;

	const birthYear = extractYear(person.birthday);
	const deathYear = extractYear(person.deathday);

	let age: number | null = null;
	if (birthYear) {
		const endYear = deathYear ?? new Date().getFullYear();
		age = endYear - birthYear;
	}

	// Career span — filter out bad TMDB data (pre-birth credits, far-future placeholders).
	// Without this, a single outlier credit can inflate the span past the person's age.
	const currentYear = new Date().getFullYear();
	const years = [...allCreditMap.values()]
		.map((c) => c.year)
		.filter((y): y is number => y !== null)
		.filter((y) => y >= (birthYear ?? 1900) && y <= currentYear + 3);
	const firstYear = years.length > 0 ? Math.min(...years) : null;
	const lastYear = years.length > 0 ? Math.max(...years) : null;
	const rawSpan = firstYear && lastYear && lastYear > firstYear ? lastYear - firstYear : null;
	// Clamp to age — can't have been working longer than you've been alive.
	const careerYears = rawSpan && age ? Math.min(rawSpan, age) : rawSpan;

	// Must-see set for the Catalog KPI + Known For section — top 10 popular cast credits
	// with meaningful vote count, weighted toward top billing.
	const knownForSorted = [...credits.cast]
		.filter((c) => (c.vote_count ?? 0) > 50)
		.sort((a, b) => {
			const aVotes = a.vote_count ?? 0;
			const bVotes = b.vote_count ?? 0;
			const aBilling = a.order !== undefined && a.order < 5 ? 1.5 : 1;
			const bBilling = b.order !== undefined && b.order < 5 ? 1.5 : 1;
			return bVotes * bBilling - aVotes * aBilling;
		});
	// Fall back to crew popularity for directors/writers whose cast list is thin.
	const rawKnownForPool =
		knownForSorted.length >= 5
			? knownForSorted.map(personCreditToCard)
			: [...credits.cast, ...(credits.crew ?? [])]
					.sort((a, b) => (b.popularity ?? 0) - (a.popularity ?? 0))
					.map((c) => ("character" in c ? personCreditToCard(c) : personCrewToCard(c as never)));

	// Dedupe by id — TMDB returns separate entries per voiced character on the same show
	// (e.g. Bryan Cranston appears multiple times for The Simpsons). Slug collision causes
	// visual duplicates. Keep the first occurrence (popularity-sorted = most meaningful role).
	const knownForSeen = new Set<string>();
	const knownForPool = rawKnownForPool.filter((c) => {
		if (knownForSeen.has(c.id)) return false;
		knownForSeen.add(c.id);
		return true;
	});

	// Must-sees = 10 top-popular credits. Same set drives the Known For grid
	// and the Must-Sees KPI so 6/10 in the ledger always matches 6 watched
	// cards in the grid above.
	const mustSee = knownForPool.slice(0, 10);

	// Frequent collaborators — aggregate across the top 15 popular credits.
	// Each title's credits fetch is cached (CACHE_TMDB_LONG) so repeat visits are cheap.
	// Limit fetch budget: 15 parallel lookups per page view.
	const collabPool = knownForPool.slice(0, 15);
	type CollabTally = {
		personId: number;
		name: string;
		profilePath: string | null;
		role: string;
		count: number;
		maxBillingOrder: number;
	};
	const tally = new Map<number, CollabTally>();
	await Promise.all(
		collabPool.map(async (credit) => {
			const type = credit.mediaType;
			const rawId = Number(credit.id.split("-")[1]);
			if (!Number.isFinite(rawId)) return;
			const c = await (type === "movie" ? getMovieCredits(rawId) : getTvCredits(rawId)).catch(
				() => null,
			);
			if (!c) return;
			// Cast — use order for billing importance
			for (const cast of c.cast ?? []) {
				if (cast.id === personId) continue;
				const t = tally.get(cast.id) ?? {
					personId: cast.id,
					name: cast.name,
					profilePath: cast.profile_path,
					role: "Actor",
					count: 0,
					maxBillingOrder: 999,
				};
				t.count += 1;
				if (cast.order !== undefined && cast.order < t.maxBillingOrder) {
					t.maxBillingOrder = cast.order;
				}
				tally.set(cast.id, t);
			}
			// Crew — only keep directors / writers / cinematographers (creative leads)
			for (const crew of c.crew ?? []) {
				if (crew.id === personId) continue;
				const role =
					crew.job === "Director"
						? "Director"
						: crew.job === "Screenplay" || crew.job === "Writer"
							? "Writer"
							: crew.job === "Director of Photography"
								? "DP"
								: crew.department === "Editing" && crew.job === "Editor"
									? "Editor"
									: null;
				if (!role) continue;
				const t = tally.get(crew.id) ?? {
					personId: crew.id,
					name: crew.name,
					profilePath: crew.profile_path,
					role,
					count: 0,
					maxBillingOrder: 999,
				};
				t.count += 1;
				// Prefer "Director" role label if they also acted
				if (role === "Director" || t.role === "Actor") t.role = role;
				tally.set(crew.id, t);
			}
		}),
	);

	// Filter to people who appear 2+ times; rank by shared count then billing order.
	const collaborators: CollaboratorPick[] = [...tally.values()]
		.filter((t) => t.count >= 2)
		.sort((a, b) => {
			if (b.count !== a.count) return b.count - a.count;
			return a.maxBillingOrder - b.maxBillingOrder;
		})
		.slice(0, 10)
		.map((t) => ({
			personId: t.personId,
			name: t.name,
			profilePath: t.profilePath,
			role: t.role,
			sharedCount: t.count,
		}));

	const eyebrow = roleToEyebrow(person.known_for_department);
	const lastName = person.name.split(" ").pop() ?? person.name;

	const originLine = [
		person.place_of_birth?.toUpperCase(),
		birthYear && deathYear
			? `${birthYear}–${deathYear}`
			: birthYear
				? `${birthYear}${age ? ` · ${age}` : ""}`
				: null,
	]
		.filter(Boolean)
		.join(" · ");

	return (
		<div className="-mt-14">
			{/* ── Hero ── */}
			<section className="relative w-full overflow-hidden">
				{/* Backdrop layer — heavily tinted poster */}
				{heroBackdropPath && (
					<div className="absolute inset-0">
						<Image
							src={`https://image.tmdb.org/t/p/w780${heroBackdropPath}`}
							alt=""
							fill
							sizes="100vw"
							className="scale-110 object-cover brightness-[0.35] blur-[2px] saturate-[0.8]"
							priority
						/>
						<div
							className="absolute inset-0"
							style={{
								background:
									"linear-gradient(to bottom, rgba(11,11,13,0.55) 0%, rgba(11,11,13,0.85) 60%, var(--background) 100%)",
							}}
						/>
					</div>
				)}
				<div
					className="absolute inset-0"
					style={{
						background:
							"radial-gradient(ellipse at top right, oklch(from var(--brand) l c h / 0.08) 0%, transparent 55%)",
					}}
				/>

				<div className="relative mx-auto max-w-[1400px] px-6 pt-12 pb-8 md:px-12 md:pt-16 md:pb-10">
					{/* Back */}
					<Link
						href="/search"
						className="mb-8 inline-flex items-center gap-2 font-mono text-[10px] tracking-[0.2em] text-ink-dim uppercase transition-colors hover:text-brand-ink"
					>
						← Back
					</Link>

					<div className="grid gap-10 md:grid-cols-[240px_1fr] md:gap-16">
						{/* Portrait + alt-photo gallery */}
						<div>
							<div className="relative h-[360px] w-[240px] overflow-hidden border border-rule bg-panel">
								{profileUrl ? (
									<Image
										src={profileUrl}
										alt={person.name}
										width={240}
										height={360}
										className="h-full w-full object-cover"
										priority
									/>
								) : (
									<div className="flex h-full w-full items-center justify-center font-serif text-6xl text-ink-faint">
										{person.name
											.split(" ")
											.map((w) => w[0])
											.slice(0, 2)
											.join("")}
									</div>
								)}
								{birthYear && (
									<div className="absolute right-0 bottom-0 left-0 bg-[rgba(11,11,13,0.8)] px-3 py-2 text-center font-mono text-[9px] tracking-[0.2em] text-ink-dim uppercase backdrop-blur-sm">
										{birthYear}
										{deathYear ? `–${deathYear}` : ""}
									</div>
								)}
							</div>

							{images?.profiles && images.profiles.length > 1 && (
								<PhotoGallery profiles={images.profiles} personName={person.name} />
							)}
						</div>

						{/* Info */}
						<div>
							{/* Eyebrow */}
							<div className="flex items-center gap-2.5 font-mono text-[11px] tracking-[0.2em] text-ink-dim uppercase">
								<span className="text-brand-ink">FILE</span>
								<span className="text-brand">·</span>
								<span>{eyebrow}</span>
							</div>

							{/* Name */}
							<h1
								className="mt-5 font-serif text-5xl font-medium leading-[0.95] text-ink md:text-7xl lg:text-[88px]"
								style={{ letterSpacing: "-0.02em" }}
							>
								{person.name}
							</h1>

							{/* Underline accent */}
							<div className="mt-6 h-px w-24 bg-brand" />

							{/* Origin line */}
							{originLine && (
								<div className="mt-5 font-mono text-[10px] tracking-[0.18em] text-ink-dim uppercase">
									{originLine}
								</div>
							)}

							{/* Credit summary */}
							<div className="mt-2 font-mono text-[10px] tracking-[0.18em] text-ink-faint uppercase">
								{totalCredits} credits
								{careerYears ? ` · ${careerYears} years active` : ""}
								{person.imdb_id ? " · " : ""}
								{person.imdb_id && (
									<a
										href={`https://www.imdb.com/name/${person.imdb_id}/`}
										target="_blank"
										rel="noopener noreferrer"
										className="text-ink-dim transition-colors hover:text-brand-ink"
									>
										IMDb ↗
									</a>
								)}
							</div>

							{/* Bio */}
							{person.biography && <ExpandableBio text={person.biography} />}

							{/* Ledger — 4 KPIs */}
							<PersonLedger
								creditIds={[...allCreditMap.keys()]}
								mustSeeIds={mustSee.map((m) => m.id)}
								totalCredits={totalCredits}
								firstYear={firstYear}
								lastYear={lastYear}
								careerYears={careerYears}
							/>

							{/* Career timeline — one bar per year, brand-tinted if you've watched any of it */}
							<CareerTimeline
								credits={[...allCreditMap.values()]}
								firstYear={firstYear}
								lastYear={lastYear}
							/>
						</div>
					</div>
				</div>
			</section>

			{/* ── Known For ── */}
			{mustSee.length > 0 && (
				<div className="mx-auto max-w-[1400px] px-6 pt-12 md:px-12 md:pt-16">
					<div className="mb-8 grid grid-cols-[auto_1fr_auto] items-baseline gap-6 border-b border-rule pb-5">
						<span className="font-serif text-5xl font-medium text-ink-faint tabular-nums md:text-6xl">
							01
						</span>
						<div>
							<div className="mb-2 flex items-center gap-2 font-mono text-[11px] tracking-[0.2em] text-ink-faint uppercase">
								<span className="text-brand-ink">/01/</span>
								<span>Known For</span>
							</div>
							<h2
								className="font-serif text-3xl font-medium text-ink md:text-5xl"
								style={{ letterSpacing: "-0.01em" }}
							>
								The{" "}
								<em className="text-brand-ink" style={{ fontStyle: "italic" }}>
									must-sees.
								</em>
							</h2>
						</div>
						<span className="font-mono text-[10px] tracking-[0.2em] text-ink-faint uppercase">
							{mustSee.length} picks
						</span>
					</div>

					<KnownForGrid items={mustSee} />
				</div>
			)}

			{/* ── Filmography section ── */}
			<div className="mx-auto max-w-[1400px] px-6 pt-14 pb-20 md:px-12 md:pt-16">
				<div className="mb-8 grid grid-cols-[auto_1fr_auto] items-baseline gap-6 border-b border-rule pb-5">
					<span className="font-serif text-5xl font-medium text-ink-faint tabular-nums md:text-6xl">
						{mustSee.length > 0 ? "02" : "01"}
					</span>
					<div>
						<div className="mb-2 flex items-center gap-2 font-mono text-[11px] tracking-[0.2em] text-ink-faint uppercase">
							<span className="text-brand-ink">/{mustSee.length > 0 ? "02" : "01"}/</span>
							<span>The Filmography</span>
						</div>
						<h2
							className="font-serif text-3xl font-medium text-ink md:text-5xl"
							style={{ letterSpacing: "-0.01em" }}
						>
							Every{" "}
							<em className="text-brand-ink" style={{ fontStyle: "italic" }}>
								{lastName}
							</em>{" "}
							in the archive
						</h2>
					</div>
					<span className="font-mono text-[10px] tracking-[0.2em] text-ink-faint uppercase">
						{totalCredits} credits
					</span>
				</div>

				<PersonFilmography castCredits={castCredits} crewCredits={crewCredits} />

				<Collaborators picks={collaborators} sectionNumber={mustSee.length > 0 ? "03" : "02"} />
			</div>
		</div>
	);
}
