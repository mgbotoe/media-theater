import { Film, MapPin, Star, Tv, User } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PosterFallback } from "@/components/media/poster-fallback";
import { AnimateIn } from "@/components/ui/animate-in";
import { tmdbPosterUrl, tmdbProfileUrl } from "@/lib/constants";
import { personCreditToCard } from "@/lib/converters";
import { getPersonCombinedCredits, getPersonDetails } from "@/lib/tmdb";
import { extractYear } from "@/lib/utils";

interface PersonPageProps {
	params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PersonPageProps): Promise<Metadata> {
	const { id } = await params;
	const personId = Number(id);
	if (Number.isNaN(personId)) return { title: "Not Found" };

	try {
		const person = await getPersonDetails(personId);
		return {
			title: person.name,
			description: person.biography?.slice(0, 160) || `Filmography for ${person.name}`,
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
	const filmography = credits.cast
		.sort((a, b) => b.popularity - a.popularity)
		.slice(0, 40)
		.map(personCreditToCard);

	const birthYear = extractYear(person.birthday);
	const deathYear = extractYear(person.deathday);
	const lifespan = birthYear
		? deathYear
			? `${birthYear}–${deathYear}`
			: `Born ${birthYear}`
		: null;

	// Top 3 most popular credits for the backdrop
	const topCredits = filmography.slice(0, 3);

	return (
		<div className="-mt-14">
			{/* ── Backdrop — blurred collage from top credits ── */}
			<section className="relative h-[300px] w-full overflow-hidden md:h-[360px]">
				{topCredits[0]?.posterPath && (
					<Image
						src={tmdbPosterUrl(topCredits[0].posterPath, "lg")!}
						alt=""
						fill
						sizes="100vw"
						className="object-cover blur-[3px] brightness-[0.2] saturate-[1.3]"
					/>
				)}
				<div
					className="absolute inset-0"
					style={{
						background: [
							"linear-gradient(to top, var(--background) 0%, rgba(10,10,22,0.5) 50%, rgba(10,10,22,0.3) 100%)",
							"linear-gradient(to right, rgba(10,10,22,0.7) 0%, transparent 50%)",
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
			<div className="relative z-10 mx-auto -mt-24 max-w-[1400px] px-4 md:px-12">
				<div className="flex flex-col gap-6 md:flex-row md:gap-10">
					{/* Photo */}
					<div className="mx-auto flex-shrink-0 md:mx-0">
						<div className="h-[240px] w-[160px] overflow-hidden rounded-2xl border-2 border-white/[0.06] bg-surface-raised shadow-[0_16px_56px_rgba(0,0,0,0.6)] md:h-[300px] md:w-[200px]">
							{profileUrl ? (
								<Image
									src={profileUrl}
									alt={person.name}
									width={200}
									height={300}
									className="h-full w-full object-cover"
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
					<div className="flex-1 pt-2 text-center md:pt-28 md:text-left">
						<h1 className="font-heading text-2xl font-bold text-text-primary md:text-[38px] md:leading-[1.1]">
							{person.name}
						</h1>

						<div className="mt-2.5 flex flex-wrap items-center justify-center gap-3 text-[13px] text-text-muted md:justify-start">
							{person.known_for_department && (
								<span className="flex items-center gap-1.5">
									<Star className="h-3 w-3 text-accent-gold" />
									{person.known_for_department}
								</span>
							)}
							{lifespan && <span>·</span>}
							{lifespan && <span>{lifespan}</span>}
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

						{person.biography && (
							<p className="mx-auto mt-4 max-w-3xl text-sm leading-[1.75] text-text-secondary md:mx-0">
								{person.biography.length > 600
									? `${person.biography.slice(0, 600)}...`
									: person.biography}
							</p>
						)}
					</div>
				</div>
			</div>

			{/* ── Filmography ── */}
			{filmography.length > 0 && (
				<AnimateIn className="mx-auto mt-12 max-w-[1400px] px-4 pb-12 md:px-12">
					<h2 className="mb-6 font-heading text-xl font-semibold text-text-primary">
						Filmography ({filmography.length})
					</h2>
					<div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
						{filmography.map((item, i) => {
							const posterUrl = tmdbPosterUrl(item.posterPath, "md");
							return (
								<Link
									key={item.id}
									href={`/title/${item.id}`}
									className="group cursor-pointer"
									style={{ animation: `fadeUp 0.35s ease-out ${0.03 + i * 0.02}s both` }}
								>
									<div className="relative overflow-hidden rounded-xl transition-all duration-[350ms] ease-out group-hover:-translate-y-1.5 group-hover:scale-[1.03] group-hover:shadow-[0_14px_36px_rgba(0,0,0,0.5),0_0_16px_var(--accent-purple-glow)]">
										{posterUrl ? (
											<Image
												src={posterUrl}
												alt={item.title}
												width={342}
												height={513}
												className="aspect-[2/3] w-full object-cover"
											/>
										) : (
											<div className="aspect-[2/3]">
												<PosterFallback title={item.title} />
											</div>
										)}

										{/* Media type */}
										<div className="absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full bg-black/50 backdrop-blur-sm">
											{item.mediaType === "tv" ? (
												<Tv className="h-2.5 w-2.5 text-accent-teal" />
											) : (
												<Film className="h-2.5 w-2.5 text-accent-gold" />
											)}
										</div>

										{/* Score */}
										{item.score !== null && item.score > 0 && (
											<div className="absolute bottom-2 left-2 rounded-md border border-[rgba(52,209,191,0.2)] bg-black/50 px-2 py-0.5 font-heading text-xs font-bold text-accent-teal backdrop-blur-lg">
												{item.score}
											</div>
										)}
									</div>

									<h4 className="mt-2.5 line-clamp-2 text-[13px] font-medium leading-[1.3] text-text-primary transition-colors duration-200 group-hover:text-accent-red">
										{item.title}
									</h4>
									{item.year && (
										<span className="mt-0.5 block text-[11px] text-text-muted">{item.year}</span>
									)}
								</Link>
							);
						})}
					</div>
				</AnimateIn>
			)}
		</div>
	);
}
