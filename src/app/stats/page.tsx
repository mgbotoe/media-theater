import type { Metadata } from "next";
import { StatsClient } from "./stats-client";

export const metadata: Metadata = {
	title: "Stats",
	description: "Your personal watch statistics and insights",
};

export default function StatsPage() {
	return <StatsClient />;
}
