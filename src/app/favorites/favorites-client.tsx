"use client";

import { Heart, Search } from "lucide-react";
import Link from "next/link";
import { PosterGrid } from "@/components/media/poster-grid";
import { useFavorites } from "@/lib/hooks/use-favorites";

export function FavoritesClient() {
	const { favorites, loaded } = useFavorites();

	if (!loaded) {
		return (
			<div className="mx-auto max-w-7xl px-4 py-6 md:px-8">
				<p className="text-text-muted">Loading favorites...</p>
			</div>
		);
	}

	return (
		<div className="mx-auto max-w-7xl px-4 py-6 md:px-8">
			<div className="mb-6 flex items-center gap-3">
				<Heart className="h-6 w-6 text-accent-red" />
				<h1 className="font-heading text-2xl font-bold text-text-primary">Favorites</h1>
				{favorites.length > 0 && (
					<span className="text-sm text-text-muted">({favorites.length})</span>
				)}
			</div>

			{favorites.length === 0 ? (
				<div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-center">
					<Heart className="h-12 w-12 text-text-muted" />
					<h2 className="font-heading text-xl font-bold text-text-primary">No favorites yet</h2>
					<p className="max-w-md text-text-secondary">
						Tap the heart icon on any movie or TV show to save it here.
					</p>
					<Link
						href="/search"
						className="mt-2 inline-flex items-center gap-2 rounded-lg bg-surface-raised px-4 py-2 text-sm font-medium text-text-primary transition-colors hover:bg-border"
					>
						<Search className="h-4 w-4" />
						Find Something to Love
					</Link>
				</div>
			) : (
				<PosterGrid items={favorites} />
			)}
		</div>
	);
}
