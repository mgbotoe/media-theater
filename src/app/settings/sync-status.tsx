"use client";

import { AlertTriangle, CheckCircle, Cloud, RefreshCw, User } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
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

	// Check Turso count on mount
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
		<section className="rounded-xl border border-border bg-surface p-5">
			<h2 className="mb-4 flex items-center gap-2 font-heading text-lg font-bold text-text-primary">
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

				<div className="space-y-1 rounded-lg bg-surface-raised px-3 py-2 text-xs">
					<div className="flex justify-between text-text-secondary">
						<span>Local (browser)</span>
						<span className="font-mono text-text-primary">{localCount.toLocaleString()}</span>
					</div>
					<div className="flex justify-between text-text-secondary">
						<span>Turso (cloud)</span>
						<span className="font-mono text-text-primary">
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
						<div className="flex items-center gap-1 pt-1 text-accent-amber">
							<AlertTriangle className="h-3 w-3" />
							Out of sync — {Math.abs(localCount - tursoCount).toLocaleString()}{" "}
							{localCount > tursoCount ? "entries not yet pushed" : "entries missing locally"}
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
				<div className="flex gap-2">
					<Button onClick={handleSyncNow} disabled={isSyncing}>
						<RefreshCw className={`mr-2 h-4 w-4 ${isSyncing ? "animate-spin" : ""}`} />
						{isSyncing ? "Syncing..." : "Sync Now"}
					</Button>
					<Button
						onClick={handleVerify}
						disabled={checking}
						className="bg-surface-raised text-text-secondary hover:text-accent-teal"
					>
						{checking ? "Checking..." : "Verify"}
					</Button>
					<Button
						onClick={logout}
						className="bg-surface-raised text-text-secondary hover:text-accent-red"
					>
						Disconnect
					</Button>
				</div>
			</div>
		</section>
	);
}
