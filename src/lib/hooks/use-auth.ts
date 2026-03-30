"use client";

import { useCallback, useSyncExternalStore } from "react";

const TOKEN_KEY = "cinevault-trakt-token";
const USER_KEY = "cinevault-trakt-user";

interface AuthState {
	userId: number | null;
	username: string | null;
	token: string | null;
	isAuthenticated: boolean;
}

const EMPTY_AUTH: AuthState = {
	userId: null,
	username: null,
	token: null,
	isAuthenticated: false,
};

export function getAuthSnapshot(): AuthState {
	if (typeof window === "undefined") return EMPTY_AUTH;
	try {
		const storedToken = localStorage.getItem(TOKEN_KEY);
		const storedUser = localStorage.getItem(USER_KEY);
		if (!storedToken || !storedUser) return EMPTY_AUTH;

		const tokenData = JSON.parse(storedToken) as Record<string, unknown>;
		const userData = JSON.parse(storedUser) as Record<string, unknown>;

		// Validate shape — prevent isAuthenticated: true with token: undefined
		const accessToken = typeof tokenData.access_token === "string" ? tokenData.access_token : null;
		const userId = typeof userData.id === "number" ? userData.id : null;
		const username = typeof userData.username === "string" ? userData.username : null;

		if (!accessToken || !userId) return EMPTY_AUTH;

		return { userId, username, token: accessToken, isAuthenticated: true };
	} catch {
		return EMPTY_AUTH;
	}
}

function getServerSnapshot(): AuthState {
	return EMPTY_AUTH;
}

// Stable reference — auth only changes on login/logout
let cachedAuth: AuthState | null = null;
let listeners: (() => void)[] = [];

function subscribe(listener: () => void) {
	listeners.push(listener);

	// Listen for cross-tab localStorage changes so other tabs pick up token refreshes
	const handleStorage = (e: StorageEvent) => {
		if (e.key === TOKEN_KEY || e.key === USER_KEY || e.key === null) {
			invalidateAuth();
		}
	};
	window.addEventListener("storage", handleStorage);

	return () => {
		listeners = listeners.filter((l) => l !== listener);
		window.removeEventListener("storage", handleStorage);
	};
}

function getSnapshot(): AuthState {
	if (!cachedAuth) {
		cachedAuth = getAuthSnapshot();
	}
	return cachedAuth;
}

function invalidateAuth() {
	cachedAuth = getAuthSnapshot();
	for (const l of listeners) l();
}

/** Update the stored access token and notify all useAuth subscribers. */
export function updateStoredToken(newAccessToken: string) {
	const stored = localStorage.getItem(TOKEN_KEY);
	if (!stored) return;
	try {
		const tokenData = JSON.parse(stored) as Record<string, unknown>;
		tokenData.access_token = newAccessToken;
		localStorage.setItem(TOKEN_KEY, JSON.stringify(tokenData));
		invalidateAuth();
	} catch {
		// corrupt token data — ignore
	}
}

export function useAuth() {
	const auth = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

	const logout = useCallback(() => {
		localStorage.removeItem(TOKEN_KEY);
		localStorage.removeItem(USER_KEY);
		invalidateAuth();
	}, []);

	return { ...auth, logout };
}
