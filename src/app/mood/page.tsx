import type { Metadata } from "next";
import { MoodClient } from "./mood-client";

export const metadata: Metadata = {
	title: "Mood",
	description: "Get AI-powered movie and TV recommendations based on your mood",
};

export default function MoodPage() {
	return <MoodClient />;
}
