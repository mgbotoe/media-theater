import type { Metadata } from "next";
import { SearchClient } from "./search-client";

export const metadata: Metadata = {
	title: "Search",
	description: "Search for movies and TV shows",
};

export default function SearchPage() {
	return <SearchClient />;
}
