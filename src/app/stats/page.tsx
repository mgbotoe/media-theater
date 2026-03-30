import type { Metadata } from "next";
import { StatsProfile } from "./stats-profile";

export const metadata: Metadata = {
	title: "Your CineVault",
	description:
		"Your cinematic profile — all-time watching stats, genres, directors, and viewing personality.",
	openGraph: {
		title: "Your CineVault Stats",
		description:
			"Your cinematic profile — all-time watching stats, genres, directors, and viewing personality.",
	},
	twitter: { card: "summary_large_image" },
};

export default function StatsPage() {
	return <StatsProfile />;
}
