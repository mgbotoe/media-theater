import { ExternalLink, Film, MapPin, Star, Tv, User } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PosterFallback } from "@/components/media/poster-fallback";
import { AnimateIn } from "@/components/ui/animate-in";
import { tmdbPosterUrl, tmdbProfileUrl } from "@/lib/constants";
import { personCreditToCard, personCrewToCard } from "@/lib/converters";
import { getPersonCombinedCredits, getPersonDetails } from "@/lib/tmdb";
import { extractYear } from "@/lib/utils";
import type { PersonCredit } from "@/types/media";
import { ExpandableBio } from "./expandable-bio";
import { PersonFilmography } from "./person-filmography";
import { WatchedStats } from "./watched-stats";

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

export default async function PersonPage({ params }: PersonPageProps) {
	const { id } = await params;
	const personId = Number(id);
	if (Number.isNaN(personId)) notFound();

	let person: Awaited<ReturnType<typeof getPersonDetails>>;
	let credits: Awaited<ReturnType<typeof getPersonCombinedCredits>>;

	try {
		[person, credits] = await Promise.all([
			getPersonDetails(personId),
			getPersonCombinedCredits(personId),
		]);
	} catch {
		notFound();
	}

	const profileUrl = tmdbProfileUrl(person.profile_path, "lg");

	// Build cast credits
	const castCredits = credits.cast
		.sort((a, b) => b.popularity - a.popularity)
		.map(personCreditToCard);

	// Build crew credits — deduplicate by title (person can have multiple crew roles on same title)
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

	// Merge all credits, deduplicate (same title can appear in cast + crew)
	const allCreditMap = new Map<string, PersonCredit>();
	for (const c of castCredits) allCreditMap.set(c.id, c);
	for (const c of crewCredits) {
		if (!allCreditMap.has(c.id)) allCreditMap.set(c.id, c);
	}
	const totalCredits = allCreditMap.size;

	// "Known For" uses significance: vote_count × top billing bonus
	const knownForSorted = [...credits.cast]
		.filter((c) => (c.vote_count ?? 0) > 50)
		.sort((a, b) => {
			const aVotes = a.vote_count ?? 0;
			const bVotes = b.vote_count ?? 0;
			const aBilling = a.order !== undefined && a.order < 5 ? 1.5 : 1;
			const bBilling = b.order !== undefined && b.order < 5 ? 1.5 : 1;
			return bVotes * bBilling - aVotes * aBilling;
		});
	const knownFor = knownForSorted.slice(0, 5).map(personCreditToCard);

	// Life info
	const birthYear = extractYear(person.birthday);
	const deathYear = extractYear(person.deathday);

	let age: number | null = null;
	if (birthYear) {
		const endYear = deathYear ?? new Date().getFullYear();
		age = endYear - birthYear;
	}

	const lifespan = birthYear
		? deathYear
			? `${birthYear}–${deathYear} (${age})`
			: `Born ${birthYear} (age ${age})`
		: null;

	// Career stats
	const years = [...allCreditMap.values()]
		.map((c) => c.year)
		.filter((y): y is number => y !== null);
	const firstYear = years.length > 0 ? Math.min(...years) : null;
	const lastYear = years.length > 0 ? Math.max(...years) : null;
	const careerSpan =
		firstYear && lastYear && lastYear > firstYear ? `${lastYear - firstYear} years active` : null;

	// Also known as (filter out duplicates of main name)
	const aliases = person.also_known_as?.filter((n) => n !== person.name) ?? [];

	return (
		<div className="-mt-14">
			{/* ── Backdrop — blurred poster with slow-zoom ── */}
			<section className="group/hero relative h-[300px] w-full overflow-hidden md:h-[380px]">
				{knownFor[0]?.posterPath && (
					<Image
						src={tmdbPosterUrl(knownFor[0].posterPath, "lg")!}
						alt=""
						fill
						sizes="100vw"
						className="object-cover blur-[3px] brightness-[0.35] saturate-[1.3] transition-transform duration-[10s] ease-out group-hover/hero:scale-[1.03]"
					/>
				)}
				<div
					className="absolute inset-0"
					style={{
						background: [
							"linear-gradient(to top, var(--background) 0%, var(--cinema-overlay-medium) 50%, var(--cinema-overlay-light) 100%)",
							"linear-gradient(to right, var(--cinema-overlay-medium) 0%, transparent 50%)",
						].join(", "),
					}}
				/>
				<div
					className="pointer-events-none absolute bottom-0 left-0 h-[300px] w-[400px] blur-[60px]"
					style={{
						background:
							"radial-gradient(ellipse at bottom left, var(--accent-purple-glow), transparent 70%)",
					}}
				/>
			</section>

			{/* ── Profile + Bio ── */}
			<div className="relative z-10 mx-auto -mt-28 max-w-[1400px] px-4 md:-mt-32 md:px-12">
				<div className="flex flex-col gap-6 md:flex-row md:gap-10">
					{/* Photo */}
					<div className="mx-auto flex-shrink-0 md:mx-0">
						<div className="group/photo h-[180px] w-[120px] overflow-hidden rounded-2xl border-2 border-white/[0.06] bg-surface-raised shadow-[0_16px_56px_rgba(0,0,0,0.6)] transition-all duration-500 hover:border-accent-purple/40 hover:-translate-y-1 hover:shadow-[0_20px_60px_rgba(0,0,0,0.6),0_0_30px_var(--accent-purple-glow)] sm:h-[240px] sm:w-[160px] md:h-[300px] md:w-[200px]">
							{profileUrl ? (
								<Image
									src={profileUrl}
									alt={person.name}
									width={200}
									height={300}
									className="h-full w-full object-cover transition-transform duration-500 group-hover/photo:scale-[1.03]"
									priority
								/>
							) : (
								<div className="flex h-full items-center justify-center">
									<User className="h-16 w-16 text-text-muted" />
								</div>
							)}
						</div>
					</div>

					{/* Info */}
					<div className="flex-1 pt-2 text-center md:pt-4 md:text-left">
						<h1 className="font-heading text-2xl font-bold text-text-primary md:text-[38px] md:leading-[1.1]">
							{person.name}
						</h1>

						{/* Meta row */}
						<div className="mt-2.5 flex flex-wrap items-center justify-center gap-3 text-[13px] text-text-muted md:justify-start">
							{person.known_for_department && (
								<span className="flex items-center gap-1.5">
									<Star className="h-3 w-3 text-accent-gold" />
									{person.known_for_department}
								</span>
							)}
							{lifespan && (
								<>
									<span>·</span>
									<span>{lifespan}</span>
								</>
							)}
							{person.place_of_birth && (
								<>
									<span>·</span>
									<span className="flex items-center gap-1">
										<MapPin className="h-3 w-3" />
										{person.place_of_birth}
									</span>
								</>
							)}
						</div>

						{/* Career stats */}
						<div className="mt-2 flex flex-wrap items-center justify-center gap-3 text-[13px] text-text-muted md:justify-start">
							<span>{totalCredits} credits</span>
							{careerSpan && (
								<>
									<span>·</span>
									<span>{careerSpan}</span>
								</>
							)}
							{person.imdb_id && (
								<>
									<span>·</span>
									<a
										href={`https://www.imdb.com/name/${person.imdb_id}/`}
										target="_blank"
										rel="noopener noreferrer"
										className="inline-flex items-center gap-1 text-[#f5c518] hover:underline"
									>
										<ExternalLink className="h-3 w-3" />
										IMDb
									</a>
								</>
							)}
						</div>

						{/* Also known as */}
						{aliases.length > 0 && (
							<p className="mt-2 text-[12px] text-text-muted">
								Also known as {aliases.slice(0, 3).join(", ")}
								{aliases.length > 3 && ` +${aliases.length - 3} more`}
							</p>
						)}

						{/* Watched stats */}
						<WatchedStats creditIds={[...allCreditMap.keys()]} personName={person.name} />

						{/* Bio */}
						{person.biography && <ExpandableBio text={person.biography} />}
					</div>
				</div>
			</div>

			{/* ── Known For — spotlight row ── */}
			{knownFor.length > 0 && (
				<AnimateIn className="mx-auto mt-10 max-w-[1400px] px-4 md:px-12">
					<h2 className="mb-5 font-heading text-xl font-semibold text-text-primary">Known For</h2>
					<div className="scrollbar-hide flex gap-4 overflow-x-auto pb-2">
						{knownFor.map((item, i) => (
							<KnownForCard key={item.id} item={item} index={i} />
						))}
					</div>
				</AnimateIn>
			)}

			{/* ── Filterable Filmography ── */}
			<AnimateIn className="mx-auto mt-10 max-w-[1400px] px-4 pb-12 md:px-12">
				<PersonFilmography castCredits={castCredits} crewCredits={crewCredits} />
			</AnimateIn>
		</div>
	);
}

function notFound(): never {
	const { notFound: nf } = require("next/navigation");
	nf();
	throw new Error("Not found");
}

/** Known For — larger cards with character name + overview on hover */
function KnownForCard({ item, index }: { item: PersonCredit; index: number }) {
	const posterUrl = tmdbPosterUrl(item.posterPath, "lg");

	return (
		<Link
			href={`/title/${item.id}`}
			className="group w-[200px] flex-shrink-0 md:w-[220px]"
			style={{ animation: `fadeUp 0.4s ease-out ${0.05 + index * 0.06}s both` }}
		>
			<div className="relative overflow-hidden rounded-xl transition-all duration-[400ms] ease-[cubic-bezier(0.22,0.61,0.36,1)] group-hover:-translate-y-1.5 group-hover:shadow-[0_16px_48px_rgba(0,0,0,0.5),0_0_20px_var(--accent-purple-glow)]">
				{posterUrl ? (
					<Image
						src={posterUrl}
						alt={item.title}
						width={220}
						height={330}
						className="aspect-[2/3] w-full object-cover transition-transform duration-600 group-hover:scale-[1.05]"
					/>
				) : (
					<div className="aspect-[2/3]">
						<PosterFallback title={item.title} />
					</div>
				)}

				{/* Media type */}
				<div className="absolute top-2.5 right-2.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/50 backdrop-blur-sm">
					{item.mediaType === "tv" ? (
						<Tv className="h-3 w-3 text-accent-teal" />
					) : (
						<Film className="h-3 w-3 text-accent-gold" />
					)}
				</div>

				{/* Score */}
				{item.score !== null && item.score > 0 && (
					<div className="absolute bottom-2.5 left-2.5 rounded-md border border-[rgba(52,209,191,0.2)] bg-black/50 px-2.5 py-0.5 font-heading text-sm font-bold text-accent-teal backdrop-blur-lg">
						{item.score}
					</div>
				)}

				{/* Hover overlay */}
				<div className="absolute inset-0 hidden flex-col justify-end bg-gradient-to-t from-[var(--cinema-overlay-heavy)] via-[var(--cinema-overlay-light)] to-transparent p-4 opacity-0 transition-opacity duration-300 group-hover:opacity-100 md:flex">
					{item.overview && (
						<p className="line-clamp-3 text-xs leading-relaxed text-text-secondary">
							{item.overview}
						</p>
					)}
				</div>
			</div>

			<h4 className="mt-2.5 line-clamp-2 text-[14px] font-semibold leading-tight text-text-primary transition-colors duration-200 group-hover:text-accent-red">
				{item.title}
			</h4>
			{item.role && (
				<span className="mt-0.5 block text-[11px] italic text-text-muted">as {item.role}</span>
			)}
			{item.year && <span className="mt-0.5 block text-[11px] text-text-muted">{item.year}</span>}
		</Link>
	);
}
