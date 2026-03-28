import { User } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { PosterGrid } from "@/components/media/poster-grid";
import { tmdbProfileUrl } from "@/lib/constants";
import { personCreditToCard } from "@/lib/converters";
import { getPersonCombinedCredits, getPersonDetails } from "@/lib/tmdb";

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

	if (Number.isNaN(personId)) {
		notFound();
	}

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

	const birthYear = person.birthday ? new Date(person.birthday).getFullYear() : null;
	const deathYear = person.deathday ? new Date(person.deathday).getFullYear() : null;
	const lifespan = birthYear
		? deathYear
			? `${birthYear}–${deathYear}`
			: `Born ${birthYear}`
		: null;

	return (
		<div className="mx-auto max-w-7xl px-4 py-8 md:px-8">
			{/* Header */}
			<div className="mb-8 flex flex-col gap-6 md:flex-row">
				{/* Photo */}
				<div className="flex-shrink-0">
					<div className="h-[300px] w-[200px] overflow-hidden rounded-xl bg-surface-raised shadow-lg">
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

				{/* Bio */}
				<div className="flex-1">
					<h1 className="mb-1 font-heading text-3xl font-bold text-text-primary">{person.name}</h1>
					<div className="mb-4 flex flex-wrap gap-3 text-sm text-text-muted">
						{person.known_for_department && <span>{person.known_for_department}</span>}
						{lifespan && <span>{lifespan}</span>}
						{person.place_of_birth && <span>{person.place_of_birth}</span>}
					</div>
					{person.biography && (
						<p className="line-clamp-8 max-w-3xl leading-relaxed text-text-secondary">
							{person.biography}
						</p>
					)}
				</div>
			</div>

			{/* Filmography */}
			{filmography.length > 0 && (
				<section>
					<h2 className="mb-4 font-heading text-xl font-bold text-text-primary">
						Filmography ({filmography.length})
					</h2>
					<PosterGrid items={filmography} />
				</section>
			)}
		</div>
	);
}
