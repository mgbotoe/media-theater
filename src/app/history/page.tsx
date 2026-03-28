import type { Metadata } from "next";
import { HistoryClient } from "./history-client";

export const metadata: Metadata = {
	title: "Watch History",
	description: "Your personal watch history with ratings and notes",
};

export default function HistoryPage() {
	return <HistoryClient />;
}
