"use client";

import { Check, Loader2, Share2, Sparkles, Trophy } from "lucide-react";
import { useCallback, useState } from "react";

import { ConvinceCard } from "@/components/vote/convince-card";
import { VoteResults } from "@/components/vote/vote-results";
import { VoterForm } from "@/components/vote/voter-form";
import { useAuth } from "@/lib/hooks/use-auth";
import { useVotePolling } from "@/lib/hooks/use-vote-polling";
import { cn } from "@/lib/utils";
import type { ConvinceCardData, VoteSession, VoteTally } from "@/types/vote";

interface Props {
	initialSession: VoteSession;
	initialCards: ConvinceCardData[];
	initialTallies: VoteTally[];
}

export function VoteSessionClient({ initialSession, initialCards, initialTallies }: Props) {
	const { token, userId } = useAuth();
	const isHost = userId === initialSession.userId;

	const [cards, setCards] = useState(initialCards);
	const [curating, setCurating] = useState(false);
	const [closing, setClosing] = useState(false);
	const [copied, setCopied] = useState(false);

	const { tallies, status, winnerId, refresh } = useVotePolling(
		initialSession.id,
		initialSession.status,
	);

	// Use polled tallies if available, else initial
	const activeTallies = tallies.length > 0 ? tallies : initialTallies;
	const isOpen = status === "open";

	const handleCurate = useCallback(async () => {
		if (!token) return;
		setCurating(true);
		try {
			const res = await fetch(`/api/vote/sessions/${initialSession.id}/curate`, {
				method: "POST",
				headers: { Authorization: `Bearer ${token}` },
			});
			const data = (await res.json()) as { cards?: ConvinceCardData[] };
			if (data.cards) {
				setCards((prev) => [...prev, ...data.cards!]);
			}
		} catch {
			// ignore
		} finally {
			setCurating(false);
		}
	}, [token, initialSession.id]);

	const handleClose = useCallback(async () => {
		if (!token) return;
		setClosing(true);
		// Find the card with most votes
		const topCard = [...activeTallies].sort((a, b) => b.votes - a.votes)[0];
		try {
			await fetch(`/api/vote/sessions/${initialSession.id}`, {
				method: "PATCH",
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${token}`,
				},
				body: JSON.stringify({ winnerId: topCard?.cardId ?? null }),
			});
			refresh();
		} catch {
			// ignore
		} finally {
			setClosing(false);
		}
	}, [token, initialSession.id, activeTallies, refresh]);

	const handleShare = useCallback(async () => {
		const url = `${window.location.origin}/vote/${initialSession.id}`;
		if (navigator.share) {
			try {
				await navigator.share({ title: initialSession.title, url });
				return;
			} catch {
				// fall through to clipboard
			}
		}
		try {
			await navigator.clipboard.writeText(url);
			setCopied(true);
			setTimeout(() => setCopied(false), 2000);
		} catch {
			// ignore
		}
	}, [initialSession.id, initialSession.title]);

	return (
		<div>
			{/* Page Head — canonical eyebrow + serif H1 */}
			<div className="mb-8">
				<div className="eyebrow mb-3">
					<span className="num">/08/</span> VOTE NIGHT
				</div>
				<h1
					className="font-serif text-4xl font-medium leading-none text-ink"
					style={{ fontFamily: "var(--serif)", letterSpacing: "-0.02em" }}
				>
					{initialSession.title}{" "}
					{initialSession.theme && (
						<em className="not-italic" style={{ color: "var(--brand-ink)" }}>
							— {initialSession.theme}
						</em>
					)}
				</h1>
			</div>

			{/* Status + share row */}
			<div className="flex items-center gap-3 border-b border-rule pb-6">
				<span
					className={cn(
						"border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em]",
						isOpen ? "border-brand/40 bg-brand/5 text-brand-ink" : "border-rule text-ink-faint",
					)}
					style={{ borderRadius: "2px" }}
				>
					{isOpen ? "Voting Open" : "Closed"}
				</span>
				<button
					type="button"
					onClick={handleShare}
					className="ml-auto flex h-8 w-8 items-center justify-center border border-rule text-ink-dim transition-all hover:border-brand/40 hover:text-brand-ink"
					style={{ borderRadius: "2px" }}
					aria-label="Share"
				>
					{copied ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
				</button>
			</div>

			{/* Host controls */}
			{isHost && isOpen && (
				<div className="mt-6 flex flex-wrap gap-3">
					<button
						type="button"
						onClick={handleCurate}
						disabled={curating}
						className="inline-flex items-center gap-2 border border-brand bg-brand px-4 py-2 font-mono text-[11px] uppercase tracking-[0.18em] text-background transition-all hover:brightness-110 disabled:opacity-40"
						style={{ borderRadius: "2px" }}
					>
						{curating ? (
							<Loader2 className="h-3.5 w-3.5 animate-spin" />
						) : (
							<Sparkles className="h-3.5 w-3.5" />
						)}
						{curating ? "AI Curating..." : "AI Curate Picks"}
					</button>
					<button
						type="button"
						onClick={handleClose}
						disabled={closing}
						className="inline-flex items-center gap-2 border border-rule bg-transparent px-4 py-2 font-mono text-[11px] uppercase tracking-[0.18em] text-ink-dim transition-all hover:border-accent-red/40 hover:text-accent-red disabled:opacity-40"
						style={{ borderRadius: "2px" }}
					>
						{closing ? (
							<Loader2 className="h-3.5 w-3.5 animate-spin" />
						) : (
							<Trophy className="h-3.5 w-3.5" />
						)}
						Close Voting
					</button>
				</div>
			)}

			{/* Cards */}
			{cards.length === 0 ? (
				/* Empty state — canonical: dashed border, italic serif, mono hint */
				<div
					className="mt-12 flex flex-col items-center gap-3 py-16 text-center"
					style={{ borderTop: "1px dashed var(--rule)" }}
				>
					<Sparkles className="h-10 w-10 text-ink-faint" />
					<p
						className="font-serif text-lg italic text-ink-dim"
						style={{ fontFamily: "var(--serif)" }}
					>
						{isHost ? "No picks yet." : "The host hasn't added any picks yet."}
					</p>
					{isHost && (
						<p className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-faint">
							Click AI Curate Picks to get started
						</p>
					)}
				</div>
			) : (
				<div className="mt-8 space-y-4">
					{cards.map((card) => (
						<ConvinceCard key={card.id} card={card} isWinner={card.id === winnerId}>
							{isOpen && (
								<VoterForm sessionId={initialSession.id} cardId={card.id} onVoted={refresh} />
							)}
						</ConvinceCard>
					))}
				</div>
			)}

			{/* Results — canonical section head */}
			{activeTallies.length > 0 && (
				<div className="mt-12">
					<div
						className="mb-6 grid gap-6 border-b border-rule pb-6"
						style={{ gridTemplateColumns: "auto 1fr auto" }}
					>
						<span
							className="font-serif font-medium leading-none text-ink-faint"
							style={{
								fontFamily: "var(--serif)",
								fontSize: "72px",
								lineHeight: 0.85,
								letterSpacing: "-0.03em",
							}}
						>
							02
						</span>
						<div>
							<div className="eyebrow mb-1">
								<span className="num">/02/</span> STANDINGS
							</div>
							<h2
								className="font-serif text-4xl font-medium text-ink"
								style={{ fontFamily: "var(--serif)", letterSpacing: "-0.02em" }}
							>
								The{" "}
								<em className="not-italic" style={{ color: "var(--brand-ink)" }}>
									results.
								</em>
							</h2>
						</div>
						<span className="self-end font-mono text-[11px] uppercase tracking-[0.18em] text-ink-faint">
							{activeTallies.reduce((sum, t) => sum + t.votes, 0)} votes
						</span>
					</div>
					<VoteResults cards={cards} tallies={activeTallies} winnerId={winnerId} />
				</div>
			)}
		</div>
	);
}
