"use client";

import { CheckCircle, Loader2, RefreshCw, XCircle } from "lucide-react";
import { useState } from "react";

interface ServiceStatus {
	name: string;
	status: "checking" | "connected" | "error";
	detail?: string;
}

async function checkService(name: string, url: string): Promise<ServiceStatus> {
	try {
		const res = await fetch(url);
		if (res.ok) {
			const data = await res.json();
			return { name, status: "connected", detail: data.detail || undefined };
		}
		return { name, status: "error", detail: `HTTP ${res.status}` };
	} catch {
		return { name, status: "error", detail: "Connection failed" };
	}
}

export function IntegrationStatus() {
	const [services, setServices] = useState<ServiceStatus[]>([]);
	const [checking, setChecking] = useState(false);

	async function runChecks() {
		setChecking(true);
		setServices([
			{ name: "TMDB", status: "checking" },
			{ name: "MDBList", status: "checking" },
			{ name: "Turso Database", status: "checking" },
			{ name: "Real-Debrid", status: "checking" },
			{ name: "Torrentio", status: "checking" },
			{ name: "Trakt", status: "checking" },
		]);

		const results = await Promise.all([
			checkService("TMDB", "/api/integrations/check?service=tmdb"),
			checkService("MDBList", "/api/integrations/check?service=mdblist"),
			checkService("Turso Database", "/api/integrations/check?service=turso"),
			checkService("Real-Debrid", "/api/integrations/check?service=realdebrid"),
			checkService("Torrentio", "/api/integrations/check?service=torrentio"),
			checkService("Trakt", "/api/integrations/check?service=trakt"),
		]);

		setServices(results);
		setChecking(false);
	}

	// No auto-fire on mount — only check when user clicks "Recheck"
	// This avoids 6 parallel API calls every time the settings page loads

	return (
		<section className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-5 md:p-6">
			<div className="mb-4 flex items-center justify-between">
				<h2 className="font-heading text-lg font-semibold text-text-primary">Integration Status</h2>
				<button
					type="button"
					onClick={runChecks}
					disabled={checking}
					className="flex items-center gap-1.5 text-xs text-text-muted transition-colors hover:text-accent-purple disabled:opacity-50"
				>
					<RefreshCw className={`h-3 w-3 ${checking ? "animate-spin" : ""}`} />
					{checking ? "Checking..." : services.length > 0 ? "Recheck" : "Check Status"}
				</button>
			</div>
			<div className="space-y-2">
				{services.map((service) => (
					<div
						key={service.name}
						className="flex items-center justify-between rounded-xl border border-white/[0.04] bg-white/[0.02] px-4 py-3 transition-colors hover:bg-white/[0.04]"
					>
						<div className="flex items-center gap-3">
							{service.status === "checking" && (
								<Loader2 className="h-4 w-4 animate-spin text-text-muted" />
							)}
							{service.status === "connected" && (
								<CheckCircle className="h-4 w-4 text-accent-teal" />
							)}
							{service.status === "error" && <XCircle className="h-4 w-4 text-accent-red" />}
							<span className="text-sm font-medium text-text-primary">{service.name}</span>
						</div>
						<span
							className={`text-xs ${
								service.status === "connected"
									? "text-accent-teal"
									: service.status === "error"
										? "text-accent-red"
										: "text-text-muted"
							}`}
						>
							{service.status === "checking"
								? "Checking..."
								: service.status === "connected"
									? service.detail || "Connected"
									: service.detail || "Error"}
						</span>
					</div>
				))}
			</div>
		</section>
	);
}
