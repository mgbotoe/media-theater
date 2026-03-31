import { and, desc, eq } from "drizzle-orm";
import type { ConvinceCardData, VoteSession, VoteTally } from "@/types/vote";
import { db } from "./client";
import { convinceCards, voteEntries, voteSessions } from "./schema";

function shortId(): string {
	return crypto.randomUUID().replace(/-/g, "").slice(0, 10);
}

/** Parse JSON string to array, defaulting to empty array */
function parseJsonArray(raw: string | null): string[] {
	if (!raw) return [];
	try {
		const parsed: unknown = JSON.parse(raw);
		return Array.isArray(parsed) ? parsed : [];
	} catch {
		return [];
	}
}

/** Map a DB convince card row to the client-facing shape */
function mapCard(row: typeof convinceCards.$inferSelect): ConvinceCardData {
	return {
		id: row.id,
		userId: row.userId,
		titleId: row.titleId,
		title: row.title,
		year: row.year,
		mediaType: row.mediaType as "movie" | "tv",
		posterPath: row.posterPath,
		backdropPath: row.backdropPath,
		genres: parseJsonArray(row.genres),
		score: row.score,
		episodeCount: row.episodeCount,
		runtime: row.runtime,
		pitch: row.pitch,
		vibeTags: parseJsonArray(row.vibeTags),
		sessionId: row.sessionId,
		createdAt: row.createdAt,
	};
}

// ── Sessions ───────────────────────────────────────────────────────

export async function createSession(
	userId: number,
	title: string,
	theme: string | null,
	voteMode: "single" | "ranked" = "single",
): Promise<VoteSession> {
	const now = Date.now();
	const session: typeof voteSessions.$inferInsert = {
		id: shortId(),
		userId,
		title,
		theme,
		voteMode,
		status: "open",
		createdAt: now,
		updatedAt: now,
	};
	await db.insert(voteSessions).values(session);
	return {
		...session,
		winnerId: null,
		closedAt: null,
	} as VoteSession;
}

export async function getSession(id: string) {
	return db.select().from(voteSessions).where(eq(voteSessions.id, id)).get();
}

export async function listUserSessions(userId: number): Promise<VoteSession[]> {
	const rows = await db
		.select()
		.from(voteSessions)
		.where(eq(voteSessions.userId, userId))
		.orderBy(desc(voteSessions.createdAt))
		.all();
	return rows as VoteSession[];
}

export async function closeSession(id: string, winnerId: string | null) {
	const now = Date.now();
	await db
		.update(voteSessions)
		.set({ status: "closed", winnerId, closedAt: now, updatedAt: now })
		.where(eq(voteSessions.id, id));
}

// ── Cards ──────────────────────────────────────────────────────────

export async function createCard(
	data: Omit<ConvinceCardData, "id" | "createdAt">,
): Promise<ConvinceCardData> {
	const id = shortId();
	const now = Date.now();
	const row: typeof convinceCards.$inferInsert = {
		id,
		userId: data.userId,
		titleId: data.titleId,
		title: data.title,
		year: data.year,
		mediaType: data.mediaType,
		posterPath: data.posterPath,
		backdropPath: data.backdropPath,
		genres: JSON.stringify(data.genres),
		score: data.score,
		episodeCount: data.episodeCount,
		runtime: data.runtime,
		pitch: data.pitch,
		vibeTags: JSON.stringify(data.vibeTags),
		sessionId: data.sessionId,
		createdAt: now,
	};
	await db.insert(convinceCards).values(row);
	return { ...data, id, createdAt: now };
}

export async function getCard(id: string): Promise<ConvinceCardData | null> {
	const row = await db.select().from(convinceCards).where(eq(convinceCards.id, id)).get();
	return row ? mapCard(row) : null;
}

export async function getSessionCards(sessionId: string): Promise<ConvinceCardData[]> {
	const rows = await db
		.select()
		.from(convinceCards)
		.where(eq(convinceCards.sessionId, sessionId))
		.all();
	return rows.map(mapCard);
}

/** Get all titles from a user's past sessions (for anti-repeat) */
export async function getPastSessionTitles(userId: number): Promise<string[]> {
	const rows = await db
		.select({ title: convinceCards.title })
		.from(convinceCards)
		.innerJoin(voteSessions, eq(convinceCards.sessionId, voteSessions.id))
		.where(eq(voteSessions.userId, userId))
		.all();
	return rows.map((r) => r.title);
}

// ── Votes ──────────────────────────────────────────────────────────

export async function castVote(
	sessionId: string,
	cardId: string,
	voterName: string,
	voterToken: string,
	rank: number | null = null,
): Promise<{ success: boolean; duplicate: boolean }> {
	// Check for duplicate
	const existing = await db
		.select({ id: voteEntries.id })
		.from(voteEntries)
		.where(
			and(
				eq(voteEntries.sessionId, sessionId),
				eq(voteEntries.cardId, cardId),
				eq(voteEntries.voterToken, voterToken),
			),
		)
		.get();

	if (existing) return { success: false, duplicate: true };

	await db.insert(voteEntries).values({
		id: shortId(),
		sessionId,
		cardId,
		voterName,
		voterToken,
		rank,
		createdAt: Date.now(),
	});
	return { success: true, duplicate: false };
}

export async function getSessionTallies(sessionId: string): Promise<VoteTally[]> {
	const votes = await db
		.select()
		.from(voteEntries)
		.where(eq(voteEntries.sessionId, sessionId))
		.all();

	const tallyMap = new Map<string, { votes: number; voters: string[] }>();
	for (const v of votes) {
		const existing = tallyMap.get(v.cardId);
		if (existing) {
			existing.votes++;
			if (!existing.voters.includes(v.voterName)) {
				existing.voters.push(v.voterName);
			}
		} else {
			tallyMap.set(v.cardId, { votes: 1, voters: [v.voterName] });
		}
	}

	return Array.from(tallyMap.entries()).map(([cardId, data]) => ({
		cardId,
		...data,
	}));
}
