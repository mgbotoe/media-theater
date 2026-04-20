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
			{/* Page Head — canonical eyebrow + serif H1 w/ italic brand accent */}
			<div className="mb-10">
				<div className="eyebrow mb-3">
					<span className="num">/09/</span> CONVINCE ME
				</div>
				<h1
					className="font-serif text-4xl font-medium leading-none tracking-tight text-ink"
					style={{ fontFamily: "var(--serif)", letterSpacing: "-0.02em" }}
				>
					Someone thinks you should{" "}
					<em className="not-italic" style={{ color: "var(--brand-ink)" }}>
						watch this.
					</em>
				</h1>
			</div>
			<ConvinceCard card={card} />
		</div>
	);
}
