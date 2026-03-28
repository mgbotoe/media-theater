"use client";

import { Sparkles } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { AiYearReview } from "@/lib/ai";

interface AiReviewProps {
	year: number;
	totalWatched: number;
	movies: number;
	tvShows: number;
	topGenres: string[];
	topRated: string[];
	avgRating: "enthusiastic" | "moderate" | "critical";
}

export function AiReview({
	year,
	totalWatched,
	movies,
	tvShows,
	topGenres,
	topRated,
	avgRating,
}: AiReviewProps) {
	const [review, setReview] = useState<AiYearReview | null>(null);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);

	async function generateReview() {
		setLoading(true);
		setError(null);
		try {
			const res = await fetch("/api/ai/year-review", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					totalWatched,
					movies,
					tvShows,
					topGenres,
					topRated,
					avgRating,
				}),
			});
			if (!res.ok) {
				setError("Failed to generate review.");
				return;
			}
			const data: AiYearReview = await res.json();
			setReview(data);
		} catch {
			setError("Something went wrong.");
		} finally {
			setLoading(false);
		}
	}

	return (
		<section>
			<h3 className="mb-3 font-heading text-sm font-bold uppercase tracking-wider text-text-primary">
				AI Personality Review
			</h3>

			{!review ? (
				<div className="rounded-2xl border border-border bg-surface p-6 text-center">
					<Sparkles className="mx-auto mb-3 h-8 w-8 text-accent-gold" />
					<p className="mb-4 text-sm text-text-secondary">
						Let AI analyze your {year} viewing habits and reveal your viewer personality.
					</p>
					<Button onClick={generateReview} disabled={loading}>
						{loading ? "Generating..." : `Generate ${year} Review`}
					</Button>
					{error && <p className="mt-3 text-xs text-accent-red">{error}</p>}
				</div>
			) : (
				<div className="space-y-4 rounded-2xl border border-border bg-surface p-6">
					<div className="text-center">
						<span className="inline-block rounded-full bg-accent-gold/10 px-4 py-1 text-sm font-bold text-accent-gold">
							{review.personality_type}
						</span>
					</div>
					<p className="leading-relaxed text-text-secondary">{review.narrative}</p>
					{review.fun_facts.length > 0 && (
						<div>
							<p className="mb-2 text-sm font-bold text-text-primary">Fun Facts</p>
							<ul className="space-y-1">
								{review.fun_facts.map((fact) => (
									<li key={fact} className="flex items-start gap-2 text-sm text-text-secondary">
										<Sparkles className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-accent-gold" />
										{fact}
									</li>
								))}
							</ul>
						</div>
					)}
				</div>
			)}
		</section>
	);
}
