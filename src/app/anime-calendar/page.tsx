import type { Metadata } from "next";

import { AnimeCalendarContent } from "./anime-calendar-content";

export const metadata: Metadata = {
	title: "Anime Calendar",
	description: "Seasonal anime airing schedule — browse current and upcoming seasons",
};

export default function AnimeCalendarPage() {
	return <AnimeCalendarContent />;
}
