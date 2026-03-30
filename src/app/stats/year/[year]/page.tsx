import type { Metadata } from "next";
import { YearReviewClient } from "./year-client";

interface YearPageProps {
	params: Promise<{ year: string }>;
}

export async function generateMetadata({ params }: YearPageProps): Promise<Metadata> {
	const { year } = await params;
	const title = `${year} Year in Review`;
	const description = `Your ${year} watching story — see what you watched, your top genres, and your viewing personality.`;

	return {
		title,
		description,
		openGraph: { title, description },
		twitter: { card: "summary_large_image", title, description },
	};
}

export default async function YearReviewPage({ params }: YearPageProps) {
	const { year } = await params;
	return <YearReviewClient year={Number(year)} />;
}
