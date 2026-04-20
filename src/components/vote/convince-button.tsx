"use client";

import { ExternalLink, Loader2, Share2 } from "lucide-react";
import { useCallback, useState } from "react";
import { useAuth } from "@/lib/hooks/use-auth";

interface ConvinceButtonProps {
	titleId: string;
}

export function ConvinceButton({ titleId }: ConvinceButtonProps) {
	const { token, isAuthenticated } = useAuth();
	const [loading, setLoading] = useState(false);
	const [cardUrl, setCardUrl] = useState<string | null>(null);

	const handleConvince = useCallback(async () => {
		if (!token) return;
		setLoading(true);
		try {
			const res = await fetch("/api/convince", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${token}`,
				},
				body: JSON.stringify({ titleId }),
			});
			const data = (await res.json()) as { card?: { id: string } };
			if (data.card) {
				const url = `${window.location.origin}/convince/${data.card.id}`;
				setCardUrl(url);
				// Try to copy to clipboard
				try {
					await navigator.clipboard.writeText(url);
				} catch {
					// ignore
				}
			}
		} catch {
			// ignore
		} finally {
			setLoading(false);
		}
	}, [token, titleId]);

	if (!isAuthenticated) return null;

	if (cardUrl) {
		return (
			<a
				href={cardUrl}
				target="_blank"
				rel="noopener noreferrer"
				className="inline-flex items-center gap-1.5 border border-brand/40 bg-brand/5 px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-brand-ink transition-all hover:bg-brand/10"
				style={{ borderRadius: "2px" }}
			>
				<ExternalLink className="h-3 w-3" />
				Link Copied — View Card
			</a>
		);
	}

	return (
		<button
			type="button"
			onClick={handleConvince}
			disabled={loading}
			className="inline-flex items-center gap-1.5 border border-rule bg-transparent px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-ink-dim transition-all hover:border-brand/40 hover:text-brand-ink disabled:opacity-40"
			style={{ borderRadius: "2px" }}
		>
			{loading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Share2 className="h-3 w-3" />}
			Convince a Friend
		</button>
	);
}
