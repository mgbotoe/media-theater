import type { Metadata } from "next";
import { MoodClient } from "./mood-client";

export const metadata: Metadata = {
	title: "Mood",
	description: "Get AI-powered movie and TV recommendations based on your mood",
};

interface MoodPageProps {
	searchParams: Promise<{ q?: string }>;
}

export default async function MoodPage({ searchParams }: MoodPageProps) {
	const { q } = await searchParams;
	return <MoodClient initialMood={q} />;
}
