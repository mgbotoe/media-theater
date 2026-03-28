"use client";

import { Loader2, Zap } from "lucide-react";
import { useEffect, useState } from "react";
import { parseSlug } from "@/lib/utils";

interface RdWatchOptionProps {
	titleId: string;
}

export function RdWatchOption({ titleId }: RdWatchOptionProps) {
	const [status, setStatus] = useState<"loading" | "available" | "unavailable">("loading");

	useEffect(() => {
		const parsed = parseSlug(titleId);
		if (!parsed) {
			setStatus("unavailable");
			return;
		}

		// Check sessionStorage cache first
		try {
			const raw = sessionStorage.getItem("cinevault-rd-cache");
			if (raw) {
				const cache = JSON.parse(raw) as Record<string, boolean>;
				if (titleId in cache) {
					setStatus(cache[titleId] ? "available" : "unavailable");
					return;
				}
			}
		} catch {
			// Ignore cache errors
		}

		const { type, tmdbId } = parsed;
		let cancelled = false;

		async function check() {
			try {
				const res = await fetch("/api/rd/check", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({
						titles: [{ titleId, type, tmdbId }],
					}),
				});
				if (!res.ok || cancelled) return;
				const data = (await res.json()) as {
					results: { titleId: string; available: boolean }[];
				};
				if (cancelled) return;
				const result = data.results.find((r) => r.titleId === titleId);
				setStatus(result?.available ? "available" : "unavailable");
			} catch {
				if (!cancelled) setStatus("unavailable");
			}
		}

		check();
		return () => {
			cancelled = true;
		};
	}, [titleId]);

	if (status === "loading") {
		return (
			<div className="flex items-center gap-2 rounded-[10px] border border-accent-teal/15 bg-accent-teal/5 px-4 py-2 text-[13px] font-medium text-text-muted">
				<Loader2 className="h-4 w-4 animate-spin text-accent-teal/50" />
				Checking Real-Debrid...
			</div>
		);
	}

	if (status === "unavailable") return null;

	return (
		<div className="flex items-center gap-2 rounded-[10px] border border-accent-teal/25 bg-accent-teal/10 px-4 py-2 text-[13px] font-medium text-accent-teal transition-all duration-200 hover:-translate-y-0.5 hover:border-accent-teal/40">
			<Zap className="h-4 w-4 fill-current" />
			Real-Debrid
			<span className="text-[11px] text-accent-teal/70">Streamable</span>
		</div>
	);
}
