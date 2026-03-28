import type { Metadata } from "next";
import { HistoryClient } from "./history-client";

export const metadata: Metadata = {
	title: "Watch Diary",
	description: "Your personal watch diary with ratings and notes",
};

export default function HistoryPage() {
	return <HistoryClient />;
}
