"use client";

import { useCallback, useEffect, useState } from "react";

const VOTER_TOKEN_KEY = "cinevault-voter-token";
const VOTER_NAME_KEY = "cinevault-voter-name";

function getOrCreateToken(): string {
	if (typeof window === "undefined") return "";
	let token = localStorage.getItem(VOTER_TOKEN_KEY);
	if (!token) {
		token = crypto.randomUUID();
		localStorage.setItem(VOTER_TOKEN_KEY, token);
	}
	return token;
}

interface VoterFormProps {
	sessionId: string;
	cardId: string;
	disabled?: boolean;
	onVoted?: () => void;
}

export function VoterForm({ sessionId, cardId, disabled, onVoted }: VoterFormProps) {
	const [name, setName] = useState("");
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [voted, setVoted] = useState(false);

	useEffect(() => {
		const saved = localStorage.getItem(VOTER_NAME_KEY);
		if (saved) setName(saved);
	}, []);

	const handleVote = useCallback(async () => {
		if (!name.trim()) return;
		setLoading(true);
		setError(null);

		localStorage.setItem(VOTER_NAME_KEY, name.trim());
		const voterToken = getOrCreateToken();

		try {
			const res = await fetch(`/api/vote/sessions/${sessionId}/vote`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ cardId, voterName: name.trim(), voterToken }),
			});

			if (res.status === 409) {
				setError("You already voted for this one!");
				setVoted(true);
				return;
			}

			if (!res.ok) {
				const data = (await res.json()) as { error?: string };
				setError(data.error ?? "Vote failed");
				return;
			}

			setVoted(true);
			onVoted?.();
		} catch {
			setError("Network error");
		} finally {
			setLoading(false);
		}
	}, [name, sessionId, cardId, onVoted]);

	if (voted) {
		return <span className="text-xs font-medium text-accent-teal">Voted as {name.trim()}</span>;
	}

	return (
		<div className="flex items-center gap-2">
			<input
				type="text"
				value={name}
				onChange={(e) => setName(e.target.value)}
				placeholder="Your name"
				className="h-8 rounded-lg border border-border bg-surface-secondary px-3 text-xs text-text-primary placeholder:text-text-muted focus:border-accent-purple/40 focus:outline-none"
				disabled={disabled || loading}
			/>
			<button
				type="button"
				onClick={handleVote}
				disabled={!name.trim() || disabled || loading}
				className="h-8 rounded-lg bg-accent-purple px-4 text-xs font-medium text-white transition-all hover:bg-accent-purple/80 disabled:opacity-40"
			>
				{loading ? "..." : "Vote"}
			</button>
			{error && <span className="text-xs text-red-400">{error}</span>}
		</div>
	);
}
