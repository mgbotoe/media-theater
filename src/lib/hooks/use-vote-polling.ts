import { useCallback, useEffect, useRef, useState } from "react";
import type { VoteTally } from "@/types/vote";

interface PollResult {
	status: "open" | "closed";
	winnerId: string | null;
	tallies: VoteTally[];
}

export function useVotePolling(sessionId: string, initialStatus: "open" | "closed") {
	const [tallies, setTallies] = useState<VoteTally[]>([]);
	const [status, setStatus] = useState(initialStatus);
	const [winnerId, setWinnerId] = useState<string | null>(null);
	const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

	const poll = useCallback(async () => {
		try {
			const res = await fetch(`/api/vote/sessions/${sessionId}/results`);
			if (!res.ok) return;
			const data = (await res.json()) as PollResult;
			setTallies(data.tallies);
			setStatus(data.status);
			setWinnerId(data.winnerId);
		} catch {
			// Silently ignore poll failures
		}
	}, [sessionId]);

	useEffect(() => {
		// Initial fetch
		poll();

		if (status === "open") {
			intervalRef.current = setInterval(poll, 5000);
		}

		return () => {
			if (intervalRef.current) clearInterval(intervalRef.current);
		};
	}, [poll, status]);

	return { tallies, status, winnerId, refresh: poll };
}
