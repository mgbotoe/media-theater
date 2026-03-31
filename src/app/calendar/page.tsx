import type { Metadata } from "next";
import { CalendarTabs } from "./calendar-tabs";

export const metadata: Metadata = {
	title: "Calendar",
	description: "Upcoming episodes and seasonal anime schedule",
};

export default function CalendarPage() {
	return <CalendarTabs />;
}
