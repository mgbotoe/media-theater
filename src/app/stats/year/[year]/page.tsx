import type { Metadata } from "next";
import { YearReviewClient } from "./year-client";

interface YearPageProps {
	params: Promise<{ year: string }>;
}

export async function generateMetadata({ params }: YearPageProps): Promise<Metadata> {
	const { year } = await params;
	return {
		title: `${year} Year in Review`,
		description: `Your ${year} watching story`,
	};
}

export default async function YearReviewPage({ params }: YearPageProps) {
	const { year } = await params;
	return <YearReviewClient year={Number(year)} />;
}
