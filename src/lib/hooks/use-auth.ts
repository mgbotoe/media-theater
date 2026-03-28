"use client";

import { useCallback, useEffect, useState } from "react";

interface AuthState {
	userId: number | null;
	username: string | null;
	token: string | null;
	isAuthenticated: boolean;
}

const TOKEN_KEY = "cinevault-trakt-token";
const USER_KEY = "cinevault-trakt-user";

export function useAuth() {
	const [auth, setAuth] = useState<AuthState>({
		userId: null,
		username: null,
		token: null,
		isAuthenticated: false,
	});

	useEffect(() => {
		const storedToken = localStorage.getItem(TOKEN_KEY);
		const storedUser = localStorage.getItem(USER_KEY);

		if (storedToken && storedUser) {
			try {
				const tokenData = JSON.parse(storedToken) as {
					access_token: string;
				};
				const userData = JSON.parse(storedUser) as {
					id: number;
					username: string;
				};
				setAuth({
					userId: userData.id,
					username: userData.username,
					token: tokenData.access_token,
					isAuthenticated: true,
				});
			} catch {
				setAuth({
					userId: null,
					username: null,
					token: null,
					isAuthenticated: false,
				});
			}
		}
	}, []);

	const logout = useCallback(() => {
		localStorage.removeItem(TOKEN_KEY);
		localStorage.removeItem(USER_KEY);
		setAuth({
			userId: null,
			username: null,
			token: null,
			isAuthenticated: false,
		});
	}, []);

	return { ...auth, logout };
}
