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
			{/* Header */}
			<div className="flex items-start justify-between gap-4">
				<div>
					<h1 className="font-heading text-2xl font-bold text-text-primary">
						{initialSession.title}
					</h1>
					{initialSession.theme && (
						<p className="mt-1 text-sm text-text-muted">Theme: {initialSession.theme}</p>
					)}
				</div>
				<div className="flex items-center gap-2">
					<span
						className={cn(
							"rounded-full px-3 py-1 text-xs font-medium",
							isOpen ? "bg-accent-teal/10 text-accent-teal" : "bg-black/[0.04] text-text-muted",
						)}
					>
						{isOpen ? "Voting Open" : "Closed"}
					</span>
					<button
						type="button"
						onClick={handleShare}
						className="flex h-8 w-8 items-center justify-center rounded-lg border border-border text-text-muted transition-all hover:border-accent-teal/30 hover:text-accent-teal"
						aria-label="Share"
					>
						{copied ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
					</button>
				</div>
			</div>

			{/* Host controls */}
			{isHost && isOpen && (
				<div className="mt-6 flex flex-wrap gap-3">
					<button
						type="button"
						onClick={handleCurate}
						disabled={curating}
						className="flex items-center gap-2 rounded-lg bg-accent-purple px-4 py-2 text-sm font-medium text-white transition-all hover:bg-accent-purple/80 disabled:opacity-40"
					>
						{curating ? (
							<Loader2 className="h-4 w-4 animate-spin" />
						) : (
							<Sparkles className="h-4 w-4" />
						)}
						{curating ? "AI Curating..." : "AI Curate Picks"}
					</button>
					<button
						type="button"
						onClick={handleClose}
						disabled={closing}
						className="flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-medium text-text-muted transition-all hover:border-red-400/30 hover:text-red-400 disabled:opacity-40"
					>
						{closing ? (
							<Loader2 className="h-4 w-4 animate-spin" />
						) : (
							<Trophy className="h-4 w-4" />
						)}
						Close Voting
					</button>
				</div>
			)}

			{/* Cards */}
			{cards.length === 0 ? (
				<div className="mt-12 flex flex-col items-center gap-3 text-center">
					<Sparkles className="h-10 w-10 text-text-muted/50" />
					<p className="text-sm text-text-muted">
						{isHost
							? "No picks yet. Click 'AI Curate Picks' to get started!"
							: "The host hasn't added any picks yet."}
					</p>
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

			{/* Results */}
			{activeTallies.length > 0 && (
				<div className="mt-10">
					<h2 className="mb-4 font-heading text-lg font-bold text-text-primary">Results</h2>
					<VoteResults cards={cards} tallies={activeTallies} winnerId={winnerId} />
				</div>
			)}
		</div>
	);
}
