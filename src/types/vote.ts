export interface VoteSession {
	id: string;
	userId: number;
	title: string;
	theme: string | null;
	voteMode: "single" | "ranked";
	status: "open" | "closed";
	winnerId: string | null;
	createdAt: number;
	closedAt: number | null;
	updatedAt: number;
}

export interface ConvinceCardData {
	id: string;
	userId: number;
	titleId: string;
	title: string;
	year: number | null;
	mediaType: "movie" | "tv";
	posterPath: string | null;
	backdropPath: string | null;
	genres: string[];
	score: number | null;
	episodeCount: number | null;
	runtime: number | null;
	pitch: string;
	vibeTags: string[];
	sessionId: string | null;
	createdAt: number;
}

export interface VoteEntry {
	id: string;
	sessionId: string;
	cardId: string;
	voterName: string;
	voterToken: string;
	rank: number | null;
	createdAt: number;
}

export interface VoteTally {
	cardId: string;
	votes: number;
	voters: string[];
}

export interface SessionWithCards extends VoteSession {
	cards: ConvinceCardData[];
	tallies: VoteTally[];
}
