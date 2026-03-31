"use client";

import { CalendarDays, Plus, Users } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/lib/hooks/use-auth";
import { cn } from "@/lib/utils";
import type { VoteSession } from "@/types/vote";

export function VoteHubClient() {
	const { token, isAuthenticated } = useAuth();
	const [sessions, setSessions] = useState<VoteSession[]>([]);
	const [loading, setLoading] = useState(true);
	const [creating, setCreating] = useState(false);
	const [title, setTitle] = useState("");
	const [theme, setTheme] = useState("");
	const [showForm, setShowForm] = useState(false);

	useEffect(() => {
		if (!token) {
			setLoading(false);
			return;
		}
		fetch("/api/vote/sessions", {
			headers: { Authorization: `Bearer ${token}` },
		})
			.then((res) => res.json())
			.then((data: { sessions?: VoteSession[] }) => setSessions(data.sessions ?? []))
			.catch(() => {})
			.finally(() => setLoading(false));
	}, [token]);

	const handleCreate = useCallback(async () => {
		if (!title.trim() || !token) return;
		setCreating(true);
		try {
			const res = await fetch("/api/vote/sessions", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${token}`,
				},
				body: JSON.stringify({
					title: title.trim(),
					theme: theme.trim() || undefined,
				}),
			});
			const data = (await res.json()) as { session?: VoteSession };
			if (data.session) {
				setSessions((prev) => [data.session!, ...prev]);
				setTitle("");
				setTheme("");
				setShowForm(false);
			}
		} catch {
			// ignore
		} finally {
			setCreating(false);
		}
	}, [title, theme, token]);

	if (!isAuthenticated) {
		return (
			<div className="flex flex-col items-center gap-4 pt-16 text-center">
				<Users className="h-12 w-12 text-text-muted" />
				<h1 className="font-heading text-2xl font-bold text-text-primary">Vote Night</h1>
				<p className="text-text-muted">Sign in with Trakt to create vote sessions.</p>
				<Link
					href="/settings"
					className="rounded-lg bg-accent-purple px-6 py-2 text-sm font-medium text-white transition-all hover:bg-accent-purple/80"
				>
					Go to Settings
				</Link>
			</div>
		);
	}

	return (
		<div>
			<div className="flex items-center justify-between">
				<h1 className="font-heading text-2xl font-bold text-text-primary">Vote Night</h1>
				<button
					type="button"
					onClick={() => setShowForm(!showForm)}
					className="flex items-center gap-2 rounded-lg bg-accent-purple px-4 py-2 text-sm font-medium text-white transition-all hover:bg-accent-purple/80"
				>
					<Plus className="h-4 w-4" />
					New Session
				</button>
			</div>

			{/* Create form */}
			{showForm && (
				<div className="mt-6 rounded-xl border border-border bg-surface-secondary p-5">
					<h2 className="mb-4 font-heading text-lg font-bold text-text-primary">
						Create a Vote Session
					</h2>
					<div className="space-y-3">
						<label className="block">
							<span className="mb-1 block text-xs text-text-muted">Session Name *</span>
							<input
								type="text"
								value={title}
								onChange={(e) => setTitle(e.target.value)}
								placeholder="e.g. Friday Anime Night"
								className="h-10 w-full rounded-lg border border-border bg-surface-primary px-3 text-sm text-text-primary placeholder:text-text-muted focus:border-accent-purple/40 focus:outline-none"
							/>
						</label>
						<label className="block">
							<span className="mb-1 block text-xs text-text-muted">
								Theme (optional — guides AI curation)
							</span>
							<input
								type="text"
								value={theme}
								onChange={(e) => setTheme(e.target.value)}
								placeholder="e.g. Mind-bending sci-fi, Cozy anime"
								className="h-10 w-full rounded-lg border border-border bg-surface-primary px-3 text-sm text-text-primary placeholder:text-text-muted focus:border-accent-purple/40 focus:outline-none"
							/>
						</label>
						<button
							type="button"
							onClick={handleCreate}
							disabled={!title.trim() || creating}
							className="h-10 rounded-lg bg-accent-purple px-6 text-sm font-medium text-white transition-all hover:bg-accent-purple/80 disabled:opacity-40"
						>
							{creating ? "Creating..." : "Create Session"}
						</button>
					</div>
				</div>
			)}

			{/* Sessions list */}
			<div className="mt-8">
				{loading ? (
					<div className="flex justify-center py-12">
						<div className="h-6 w-6 animate-spin rounded-full border-2 border-accent-purple border-t-transparent" />
					</div>
				) : sessions.length === 0 ? (
					<div className="flex flex-col items-center gap-3 py-12 text-center">
						<Users className="h-10 w-10 text-text-muted/50" />
						<p className="text-sm text-text-muted">No sessions yet. Create your first one!</p>
					</div>
				) : (
					<div className="space-y-3">
						{sessions.map((s) => (
							<Link
								key={s.id}
								href={`/vote/${s.id}`}
								className={cn(
									"flex items-center justify-between rounded-xl border border-border bg-surface-secondary p-4 transition-all hover:border-accent-purple/20",
								)}
							>
								<div>
									<h3 className="font-heading text-sm font-bold text-text-primary">{s.title}</h3>
									{s.theme && <p className="mt-0.5 text-xs text-text-muted">Theme: {s.theme}</p>}
								</div>
								<div className="flex items-center gap-3 text-xs text-text-muted">
									<span
										className={cn(
											"rounded-full px-2 py-0.5 text-[10px] font-medium",
											s.status === "open"
												? "bg-accent-teal/10 text-accent-teal"
												: "bg-black/[0.04] text-text-muted",
										)}
									>
										{s.status === "open" ? "Open" : "Closed"}
									</span>
									<CalendarDays className="h-3.5 w-3.5" />
									{new Date(s.createdAt).toLocaleDateString()}
								</div>
							</Link>
						))}
					</div>
				)}
			</div>
		</div>
	);
}
