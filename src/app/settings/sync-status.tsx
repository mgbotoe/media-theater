"use client";

import { Cloud, RefreshCw, User } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/hooks/use-auth";

export function SyncStatus() {
	const { isAuthenticated, username, logout } = useAuth();
	const [syncing, setSyncing] = useState(false);

	if (!isAuthenticated) return null;

	async function forceSync() {
		setSyncing(true);
		// Trigger a page reload to re-run all hook syncs
		setTimeout(() => {
			window.location.reload();
		}, 500);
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
				<div className="flex gap-2">
					<Button onClick={forceSync} disabled={syncing}>
						<RefreshCw className={`mr-2 h-4 w-4 ${syncing ? "animate-spin" : ""}`} />
						{syncing ? "Syncing..." : "Sync Now"}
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
