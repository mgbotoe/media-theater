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

	// Shared page head — rendered for both auth states
	const pageHead = (
		<div className="mb-10">
			<div className="eyebrow mb-3">
				<span className="num">/08/</span> VOTE NIGHT
			</div>
			<h1
				className="font-serif text-4xl font-medium leading-none text-ink"
				style={{ fontFamily: "var(--serif)", letterSpacing: "-0.02em" }}
			>
				Pick what you{" "}
				<em className="not-italic" style={{ color: "var(--brand-ink)" }}>
					watch next.
				</em>
			</h1>
		</div>
	);

	if (!isAuthenticated) {
		return (
			<div>
				{pageHead}
				{/* Empty/unauthenticated state — canonical: dashed border, italic serif, mono hint */}
				<div
					className="flex flex-col items-center gap-4 py-16 text-center"
					style={{ borderTop: "1px dashed var(--rule)" }}
				>
					<Users className="h-10 w-10 text-ink-faint" />
					<p
						className="font-serif text-lg italic text-ink-dim"
						style={{ fontFamily: "var(--serif)" }}
					>
						Sign in to create and join vote sessions.
					</p>
					<p className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-faint">
						Trakt account required
					</p>
					<Link
						href="/settings"
						className="mt-2 inline-flex items-center border border-brand bg-brand px-6 py-2 font-mono text-[11px] uppercase tracking-[0.18em] text-background transition-all hover:brightness-110"
						style={{ borderRadius: "2px" }}
					>
						Go to Settings
					</Link>
				</div>
			</div>
		);
	}

	return (
		<div>
			{pageHead}
			<div className="flex items-center justify-between border-b border-rule pb-6">
				<div />
				<button
					type="button"
					onClick={() => setShowForm(!showForm)}
					className="inline-flex items-center gap-2 border border-brand bg-brand px-4 py-2 font-mono text-[11px] uppercase tracking-[0.18em] text-background transition-all hover:brightness-110"
					style={{ borderRadius: "2px" }}
				>
					<Plus className="h-3.5 w-3.5" />
					New Session
				</button>
			</div>

			{/* Create form */}
			{showForm && (
				<div className="mt-6 border border-rule bg-panel p-5">
					{/* Section head for form */}
					<div className="mb-5 flex items-baseline gap-4 border-b border-rule pb-4">
						<span
							className="font-serif text-5xl font-medium leading-none text-ink-faint"
							style={{ fontFamily: "var(--serif)" }}
						>
							01
						</span>
						<h2
							className="font-serif text-2xl font-medium text-ink"
							style={{ fontFamily: "var(--serif)" }}
						>
							Create a{" "}
							<em className="not-italic" style={{ color: "var(--brand-ink)" }}>
								session
							</em>
						</h2>
					</div>
					<div className="space-y-4">
						<label className="block">
							<span className="mb-1.5 block font-mono text-[11px] uppercase tracking-[0.18em] text-ink-faint">
								Session Name *
							</span>
							<input
								type="text"
								value={title}
								onChange={(e) => setTitle(e.target.value)}
								placeholder="e.g. Friday Anime Night"
								className="h-10 w-full border border-rule bg-panel px-3 font-sans text-sm text-ink placeholder:text-ink-faint focus:border-brand focus:outline-none"
								style={{ borderRadius: "2px" }}
							/>
						</label>
						<label className="block">
							<span className="mb-1.5 block font-mono text-[11px] uppercase tracking-[0.18em] text-ink-faint">
								Theme — guides AI curation
							</span>
							<input
								type="text"
								value={theme}
								onChange={(e) => setTheme(e.target.value)}
								placeholder="e.g. Mind-bending sci-fi, Cozy anime"
								className="h-10 w-full border border-rule bg-panel px-3 font-sans text-sm text-ink placeholder:text-ink-faint focus:border-brand focus:outline-none"
								style={{ borderRadius: "2px" }}
							/>
						</label>
						<button
							type="button"
							onClick={handleCreate}
							disabled={!title.trim() || creating}
							className="h-10 border border-brand bg-brand px-6 font-mono text-[11px] uppercase tracking-[0.18em] text-background transition-all hover:brightness-110 disabled:opacity-40"
							style={{ borderRadius: "2px" }}
						>
							{creating ? "Creating..." : "Create Session"}
						</button>
					</div>
				</div>
			)}

			{/* Sessions list */}
			<div className="mt-8">
				{loading ? (
					/* Loading state — canonical: dashed border, italic serif, mono hint */
					<div
						className="flex flex-col items-center gap-3 py-16 text-center"
						style={{ borderTop: "1px dashed var(--rule)" }}
					>
						<p
							className="font-serif text-lg italic text-ink-dim"
							style={{ fontFamily: "var(--serif)" }}
						>
							Loading your sessions…
						</p>
						<p className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-faint">
							One moment
						</p>
					</div>
				) : sessions.length === 0 ? (
					/* Empty state — canonical: dashed border, italic serif, mono hint */
					<div
						className="flex flex-col items-center gap-3 py-16 text-center"
						style={{ borderTop: "1px dashed var(--rule)" }}
					>
						<Users className="h-10 w-10 text-ink-faint" />
						<p
							className="font-serif text-lg italic text-ink-dim"
							style={{ fontFamily: "var(--serif)" }}
						>
							No sessions yet.
						</p>
						<p className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-faint">
							Create your first one above
						</p>
					</div>
				) : (
					<div className="space-y-2">
						{sessions.map((s) => (
							<Link
								key={s.id}
								href={`/vote/${s.id}`}
								className={cn(
									"flex items-center justify-between border border-rule bg-panel p-4 transition-all hover:border-brand/40 hover:bg-panel-2",
								)}
								style={{ borderRadius: 0 }}
							>
								<div>
									<h3
										className="font-serif text-base font-medium text-ink"
										style={{ fontFamily: "var(--serif)" }}
									>
										{s.title}
									</h3>
									{s.theme && (
										<p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">
											{s.theme}
										</p>
									)}
								</div>
								<div className="flex items-center gap-3 font-mono text-[10px] text-ink-faint">
									<span
										className={cn(
											"border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em]",
											s.status === "open"
												? "border-brand/40 bg-brand/5 text-brand-ink"
												: "border-rule text-ink-faint",
										)}
										style={{ borderRadius: "2px" }}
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
