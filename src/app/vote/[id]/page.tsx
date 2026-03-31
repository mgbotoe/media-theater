import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSession, getSessionCards, getSessionTallies } from "@/lib/db/vote-helpers";
import { VoteSessionClient } from "./vote-session-client";

interface Props {
	params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
	const { id } = await params;
	const session = await getSession(id);
	if (!session) return { title: "Not Found" };

	return {
		title: `${session.title} — Vote Night`,
		description: `Vote on what to watch for "${session.title}"`,
	};
}

export default async function VoteSessionPage({ params }: Props) {
	const { id } = await params;
	const session = await getSession(id);
	if (!session) notFound();

	const [cards, tallies] = await Promise.all([getSessionCards(id), getSessionTallies(id)]);

	return (
		<div className="mx-auto max-w-4xl px-4 pt-20 pb-24 md:px-12">
			<VoteSessionClient
				initialSession={{
					...session,
					voteMode: session.voteMode as "single" | "ranked",
					status: session.status as "open" | "closed",
				}}
				initialCards={cards}
				initialTallies={tallies}
			/>
		</div>
	);
}
