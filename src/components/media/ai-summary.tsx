"use client";

import { Loader2, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { AiSummary as SummaryResponse } from "@/lib/ai";

interface AiSummaryProps {
	title: string;
	year: number | null;
	overview: string;
	genres: string[];
}

export function AiSummary({ title, year, overview, genres }: AiSummaryProps) {
	const [data, setData] = useState<SummaryResponse | null>(null);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState(false);
	const abortRef = useRef<AbortController | null>(null);

	useEffect(() => {
		return () => abortRef.current?.abort();
	}, []);

	async function fetchSummary() {
		if (loading) return;

		abortRef.current?.abort();
		const controller = new AbortController();
		abortRef.current = controller;

		setLoading(true);
		setError(false);

		try {
			const res = await fetch("/api/ai/summary", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ title, year, overview, genres }),
				signal: controller.signal,
			});

			if (!res.ok) throw new Error("Failed");
			const json = await res.json();

			if (!controller.signal.aborted) {
				setData(json.summary ?? null);
			}
		} catch (err) {
			if (err instanceof DOMException && err.name === "AbortError") return;
			if (!controller.signal.aborted) {
				setError(true);
			}
		} finally {
			if (!controller.signal.aborted) {
				setLoading(false);
			}
		}
	}

	if (data) {
		return (
			<section>
				<div className="mb-3 flex items-center gap-2">
					<Sparkles className="h-5 w-5 text-accent-purple" />
					<h2 className="font-heading text-xl font-bold text-text-primary">AI Take</h2>
				</div>
				<div className="rounded-xl border border-accent-purple/20 bg-accent-purple/5 p-4">
					<p className="leading-relaxed text-text-secondary">{data.summary}</p>
					{data.who_its_for && (
						<p className="mt-3 text-sm italic text-text-muted">{data.who_its_for}</p>
					)}
					{data.vibe_tags.length > 0 && (
						<div className="mt-3 flex flex-wrap gap-1.5">
							{data.vibe_tags.map((tag) => (
								<Badge key={tag} variant="accent">
									{tag}
								</Badge>
							))}
						</div>
					)}
				</div>
			</section>
		);
	}

	return (
		<section>
			<Button variant="ghost" size="sm" onClick={fetchSummary} disabled={loading}>
				{loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
				{error ? "Try again" : "Get AI Take"}
			</Button>
		</section>
	);
}
