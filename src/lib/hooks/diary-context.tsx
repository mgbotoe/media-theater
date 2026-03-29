"use client";

import { createContext, type ReactNode, useContext } from "react";
import { type DiaryReturn, useDiaryInternal } from "./use-diary";

const DiaryContext = createContext<DiaryReturn | null>(null);

/**
 * Single diary instance for the entire app.
 * Wrap in layout.tsx so all useDiary() consumers share one sync connection.
 */
export function DiaryProvider({ children }: { children: ReactNode }) {
	const diary = useDiaryInternal();
	return <DiaryContext.Provider value={diary}>{children}</DiaryContext.Provider>;
}

/**
 * Read diary from the shared context.
 * Falls back to a standalone instance if no provider (shouldn't happen in practice).
 */
export function useDiaryFromContext(): DiaryReturn {
	const ctx = useContext(DiaryContext);
	if (!ctx) {
		throw new Error("useDiary must be used within DiaryProvider");
	}
	return ctx;
}
