"use client";

import { createContext, useContext } from "react";

const RdContext = createContext<Set<string>>(new Set());

export function RdProvider({
	available,
	children,
}: {
	available: Set<string>;
	children: React.ReactNode;
}) {
	return <RdContext.Provider value={available}>{children}</RdContext.Provider>;
}

export function useRdContext(): Set<string> {
	return useContext(RdContext);
}
