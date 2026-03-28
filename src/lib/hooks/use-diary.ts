"use client";

import { useCallback, useEffect, useState } from "react";

export interface DiaryEntry {
	id: string;
	titleId: string;
	title: string;
	posterPath: string | null;
	mediaType: "movie" | "tv";
	year: number | null;
	watchedAt: string;
	rating: string;
	notes: string;
}

const STORAGE_KEY = "cinevault-diary";

function loadEntries(): DiaryEntry[] {
	if (typeof window === "undefined") return [];
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		return raw ? (JSON.parse(raw) as DiaryEntry[]) : [];
	} catch {
		return [];
	}
}

function saveEntries(entries: DiaryEntry[]) {
	localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

export function useDiary() {
	const [entries, setEntries] = useState<DiaryEntry[]>([]);
	const [loaded, setLoaded] = useState(false);

	useEffect(() => {
		setEntries(loadEntries());
		setLoaded(true);
	}, []);

	const addEntry = useCallback((entry: Omit<DiaryEntry, "id">) => {
		const newEntry: DiaryEntry = {
			...entry,
			id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
		};
		setEntries((prev) => {
			const updated = [newEntry, ...prev];
			saveEntries(updated);
			return updated;
		});
		return newEntry;
	}, []);

	const removeEntry = useCallback((id: string) => {
		setEntries((prev) => {
			const updated = prev.filter((e) => e.id !== id);
			saveEntries(updated);
			return updated;
		});
	}, []);

	const getEntryForTitle = useCallback(
		(titleId: string) => entries.find((e) => e.titleId === titleId) ?? null,
		[entries],
	);

	const importEntries = useCallback((newEntries: Omit<DiaryEntry, "id">[]) => {
		setEntries((prev) => {
			const existingKeys = new Set(prev.map((e) => `${e.titleId}-${e.watchedAt}`));
			const deduped = newEntries
				.filter((e) => !existingKeys.has(`${e.titleId}-${e.watchedAt}`))
				.map((e) => ({
					...e,
					id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
				}));
			const updated = [...deduped, ...prev].sort(
				(a, b) => new Date(b.watchedAt).getTime() - new Date(a.watchedAt).getTime(),
			);
			saveEntries(updated);
			return updated;
		});
	}, []);

	return { entries, loaded, addEntry, removeEntry, getEntryForTitle, importEntries };
}
