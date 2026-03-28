"use client";

import { AlertTriangle, CheckCircle, Cloud, RefreshCw, User } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/lib/hooks/use-auth";
import { useDiary } from "@/lib/hooks/use-diary";

export function SyncStatus() {
	const { isAuthenticated, username, token, logout } = useAuth();
	const { entries, syncStatus, lastSyncResult, pushAll } = useDiary();
	const [tursoCount, setTursoCount] = useState<number | null>(null);
	const [checking, setChecking] = useState(false);
	const [message, setMessage] = useState<string | null>(null);
	const [messageType, setMessageType] = useState<"info" | "error">("info");

	const checkTursoCount = useCallback(async () => {
		if (!token) {
			setMessage("No auth token — try reconnecting Trakt");
			setMessageType("error");
			return;
		}
		setChecking(true);
		try {
			const res = await fetch("/api/sync/diary?count=true", {
				headers: { Authorization: `Bearer ${token}` },
			});
			if (!res.ok) {
				setMessage(`Verify failed: ${res.status} ${res.statusText}`);
				setMessageType("error");
				return;
			}
			const data = (await res.json()) as { count: number };
			setTursoCount(data.count);
			setMessage(null);
		} catch (err) {
			setMessage(`Verify failed: ${err instanceof Error ? err.message : "network error"}`);
			setMessageType("error");
		} finally {
			setChecking(false);
		}
	}, [token]);

	useEffect(() => {
		if (isAuthenticated) checkTursoCount();
	}, [isAuthenticated, checkTursoCount]);

	if (!isAuthenticated) return null;

	const isSyncing = syncStatus === "syncing";
	const localCount = entries.length;
	const inSync = tursoCount !== null && tursoCount === localCount;
	const outOfSync = tursoCount !== null && tursoCount !== localCount;

	async function handleSyncNow() {
		setMessage("Pushing all entries to Turso...");
		setMessageType("info");
		const result = await pushAll();
		if (result) {
			setMessage(
				`Pushed ${result.total.toLocaleString()} entries (${result.inserted.toLocaleString()} new, ${result.updated.toLocaleString()} updated)`,
			);
			setMessageType("info");
			await checkTursoCount();
		} else {
			setMessage("Sync failed — check console for details");
			setMessageType("error");
		}
	}

	async function handleVerify() {
		setMessage("Checking Turso...");
		setMessageType("info");
		await checkTursoCount();
	}

	return (
		<section className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-5 md:p-6">
			<h2 className="mb-4 flex items-center gap-2 font-heading text-lg font-semibold text-text-primary">
				<Cloud className="h-5 w-5 text-accent-teal" />
				Cross-Device Sync
			</h2>
			<div className="space-y-3">
				<div className="flex items-center gap-2 text-sm text-text-secondary">
					<User className="h-4 w-4" />
					<span>
						Connected as <strong className="text-text-primary">{username}</strong>
					</span>
				</div>

				{/* Sync stats */}
				<div className="space-y-1.5 rounded-xl border border-white/[0.04] bg-white/[0.02] px-4 py-3 text-xs">
					<div className="flex justify-between text-text-secondary">
						<span>Local (browser)</span>
						<span className="font-heading font-bold text-text-primary">
							{localCount.toLocaleString()}
						</span>
					</div>
					<div className="flex justify-between text-text-secondary">
						<span>Turso (cloud)</span>
						<span className="font-heading font-bold text-text-primary">
							{tursoCount !== null ? tursoCount.toLocaleString() : "—"}
						</span>
					</div>
					{inSync && (
						<div className="flex items-center gap-1 pt-1 text-accent-teal">
							<CheckCircle className="h-3 w-3" />
							In sync
						</div>
					)}
					{outOfSync && (
						<div className="flex items-center gap-1 pt-1 text-accent-gold">
							<AlertTriangle className="h-3 w-3" />
							Out of sync — {Math.abs(localCount - (tursoCount ?? 0)).toLocaleString()}{" "}
							{localCount > (tursoCount ?? 0)
								? "entries not yet pushed"
								: "entries missing locally"}
						</div>
					)}
				</div>

				{message && (
					<p
						className={`text-xs ${messageType === "error" ? "text-accent-red" : "text-text-muted"}`}
					>
						{message}
					</p>
				)}
				{lastSyncResult && !message && (
					<p className="text-xs text-text-muted">
						Last push: {lastSyncResult.inserted.toLocaleString()} new,{" "}
						{lastSyncResult.updated.toLocaleString()} updated
					</p>
				)}

				{/* Action buttons */}
				<div className="flex flex-wrap gap-2">
					<button
						type="button"
						onClick={handleSyncNow}
						disabled={isSyncing}
						className="inline-flex items-center gap-2 rounded-[10px] bg-accent-teal/10 px-4 py-2 text-[13px] font-semibold text-accent-teal transition-all duration-200 hover:bg-accent-teal/20 disabled:opacity-50"
					>
						<RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? "animate-spin" : ""}`} />
						{isSyncing ? "Syncing..." : "Sync Now"}
					</button>
					<button
						type="button"
						onClick={handleVerify}
						disabled={checking}
						className="rounded-[10px] border border-white/[0.08] bg-white/[0.06] px-4 py-2 text-[13px] font-semibold text-text-secondary transition-all duration-200 hover:bg-white/10 disabled:opacity-50"
					>
						{checking ? "Checking..." : "Verify"}
					</button>
					<button
						type="button"
						onClick={logout}
						className="rounded-[10px] border border-white/[0.08] bg-white/[0.06] px-4 py-2 text-[13px] font-semibold text-text-secondary transition-all duration-200 hover:text-accent-red"
					>
						Disconnect
					</button>
				</div>
			</div>
		</section>
	);
}
