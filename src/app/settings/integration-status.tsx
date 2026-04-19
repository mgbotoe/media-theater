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
		<section className="border border-rule bg-panel p-5 md:p-6">
			<div className="mb-4 flex items-center justify-between">
				<div>
					<div className="eyebrow mb-1">
						<span className="num">/01/</span> INTEGRATIONS
					</div>
					<h2 className="font-serif text-2xl font-medium text-ink">Integration Status</h2>
				</div>
				<button
					type="button"
					onClick={runChecks}
					disabled={checking}
					className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-faint transition-colors hover:text-brand-ink disabled:opacity-50"
				>
					<RefreshCw className={`h-3 w-3 ${checking ? "animate-spin" : ""}`} />
					{checking ? "Checking..." : services.length > 0 ? "Recheck" : "Check Status"}
				</button>
			</div>
			<div className="space-y-2">
				{services.map((service) => (
					<div
						key={service.name}
						className="flex items-center justify-between border border-rule bg-panel-2 px-4 py-3 transition-colors hover:border-ink-faint"
					>
						<div className="flex items-center gap-3">
							{service.status === "checking" && (
								<Loader2 className="h-4 w-4 animate-spin text-ink-faint" />
							)}
							{service.status === "connected" && <CheckCircle className="h-4 w-4 text-brand-ink" />}
							{service.status === "error" && <XCircle className="h-4 w-4 text-ink-dim" />}
							<span className="text-sm font-medium text-ink">{service.name}</span>
						</div>
						<span
							className={`font-mono text-[11px] uppercase tracking-[0.14em] ${
								service.status === "connected"
									? "text-brand-ink"
									: service.status === "error"
										? "text-ink-dim"
										: "text-ink-faint"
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
