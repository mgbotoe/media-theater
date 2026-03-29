import type { Metadata } from "next";
import { StatsProfile } from "./stats-profile";

export const metadata: Metadata = {
	title: "Your CineVault",
	description: "Your cinematic profile — all-time watching stats and patterns",
};

export default function StatsPage() {
	return <StatsProfile />;
}
