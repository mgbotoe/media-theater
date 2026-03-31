import type { Metadata } from "next";
import { VoteHubClient } from "./vote-hub-client";

export const metadata: Metadata = {
	title: "Vote Night",
	description: "Create a watch night vote session with your friends",
};

export default function VotePage() {
	return (
		<div className="mx-auto max-w-4xl px-4 pt-20 pb-24 md:px-12">
			<VoteHubClient />
		</div>
	);
}
