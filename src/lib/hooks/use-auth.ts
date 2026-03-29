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

function getAuthSnapshot(): AuthState {
	if (typeof window === "undefined") return EMPTY_AUTH;
	try {
		const storedToken = localStorage.getItem(TOKEN_KEY);
		const storedUser = localStorage.getItem(USER_KEY);
		if (!storedToken || !storedUser) return EMPTY_AUTH;

		const tokenData = JSON.parse(storedToken) as { access_token: string };
		const userData = JSON.parse(storedUser) as {
			id: number;
			username: string;
		};
		return {
			userId: userData.id,
			username: userData.username,
			token: tokenData.access_token,
			isAuthenticated: true,
		};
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
	return () => {
		listeners = listeners.filter((l) => l !== listener);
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
