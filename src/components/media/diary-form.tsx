"use client";

import { BookOpen, Check } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useDiary } from "@/lib/hooks/use-diary";
import { EMOJI_RATINGS } from "@/lib/ratings";

interface DiaryFormProps {
	titleId: string;
	title: string;
	posterPath: string | null;
	mediaType: "movie" | "tv";
	year: number | null;
}

export function DiaryForm({ titleId, title, posterPath, mediaType, year }: DiaryFormProps) {
	const { addEntry, getEntryForTitle, getEntriesForTitle, loaded } = useDiary();
	const [showForm, setShowForm] = useState(false);
	const [rating, setRating] = useState("");
	const [notes, setNotes] = useState("");

	const existingEntry = loaded ? getEntryForTitle(titleId) : null;
	const watchCount = loaded ? getEntriesForTitle(titleId).length : 0;

	if (!loaded) return null;

	if (existingEntry && !showForm) {
		return (
			<div className="flex items-center gap-2 rounded-lg bg-surface-raised px-3 py-2 text-sm">
				<Check className="h-4 w-4 text-rating-great" />
				<span className="text-text-secondary">
					Watched{watchCount > 1 ? ` ${watchCount}x` : ""} — {existingEntry.rating}
				</span>
				{existingEntry.notes && (
					<span className="line-clamp-1 italic text-text-muted">
						&quot;{existingEntry.notes}&quot;
					</span>
				)}
				<Button variant="ghost" size="sm" onClick={() => setShowForm(true)} className="ml-auto">
					<BookOpen className="h-4 w-4" />
					Watch Again
				</Button>
			</div>
		);
	}

	if (!showForm) {
		return (
			<Button variant="ghost" size="sm" onClick={() => setShowForm(true)}>
				<BookOpen className="h-4 w-4" />
				Mark as Watched
			</Button>
		);
	}

	function handleSubmit() {
		if (!rating) return;
		addEntry({
			titleId,
			title,
			posterPath,
			mediaType,
			year,
			watchedAt: new Date().toISOString(),
			rating,
			notes,
		});
		setShowForm(false);
	}

	return (
		<div className="space-y-3 rounded-xl border border-border bg-surface p-4">
			<p className="text-sm font-medium text-text-primary">How was it?</p>

			<div className="flex flex-wrap gap-2">
				{EMOJI_RATINGS.map((r) => (
					<button
						key={r.emoji}
						type="button"
						onClick={() => setRating(r.emoji)}
						className={`rounded-lg border px-3 py-1.5 text-sm transition-all ${
							rating === r.emoji
								? "border-accent-purple bg-accent-purple/10"
								: "border-border hover:border-border-hover"
						}`}
					>
						{r.emoji} {r.label}
					</button>
				))}
			</div>

			<textarea
				value={notes}
				onChange={(e) => setNotes(e.target.value)}
				placeholder="Any thoughts? (optional)"
				className="h-20 w-full resize-none rounded-lg border border-border bg-background px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus:border-accent-purple focus:outline-none"
			/>

			<div className="flex gap-2">
				<Button size="sm" onClick={handleSubmit} disabled={!rating}>
					Save
				</Button>
				<Button variant="ghost" size="sm" onClick={() => setShowForm(false)}>
					Cancel
				</Button>
			</div>
		</div>
	);
}
