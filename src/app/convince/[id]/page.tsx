import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ConvinceCard } from "@/components/vote/convince-card";
import { getCard } from "@/lib/db/vote-helpers";

interface Props {
	params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
	const { id } = await params;
	const card = await getCard(id);
	if (!card) return { title: "Not Found" };

	return {
		title: `${card.title} — Convince Me`,
		description: card.pitch,
		openGraph: {
			title: `${card.title} — Convince Me`,
			description: card.pitch,
		},
		twitter: {
			card: "summary_large_image",
			title: `${card.title} — Convince Me`,
			description: card.pitch,
		},
	};
}

export default async function ConvinceCardPage({ params }: Props) {
	const { id } = await params;
	const card = await getCard(id);
	if (!card) notFound();

	return (
		<div className="mx-auto max-w-2xl px-4 pt-20 pb-24 md:px-12">
			<p className="mb-6 text-center text-sm text-text-muted">Someone thinks you should watch...</p>
			<ConvinceCard card={card} />
		</div>
	);
}
