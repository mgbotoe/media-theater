import type { Metadata } from "next";
import { CalendarContent } from "./calendar-content";

export const metadata: Metadata = {
	title: "Calendar",
	description: "Upcoming episodes for your tracked shows",
};

export default function CalendarPage() {
	return <CalendarContent />;
}
