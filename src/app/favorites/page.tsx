import type { Metadata } from "next";
import { FavoritesClient } from "./favorites-client";

export const metadata: Metadata = {
	title: "Favorites",
	description: "Your favorite movies and TV shows",
};

export default function FavoritesPage() {
	return <FavoritesClient />;
}
