"use client";

import { CheckCircle, Loader2, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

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
			return {
				name,
				status: "connected",
				detail: data.detail || undefined,
			};
		}
		return {
			name,
			status: "error",
			detail: `HTTP ${res.status}`,
		};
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

	useEffect(() => {
		runChecks();
	}, []);

	return (
		<section className="rounded-xl border border-border bg-surface p-5">
			<div className="mb-4 flex items-center justify-between">
				<h2 className="font-heading text-lg font-bold text-text-primary">Integration Status</h2>
				<Button
					onClick={runChecks}
					disabled={checking}
					className="bg-surface-raised text-text-primary hover:bg-border"
				>
					{checking ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
					{checking ? "Checking..." : "Recheck"}
				</Button>
			</div>
			<div className="space-y-3">
				{services.map((service) => (
					<div
						key={service.name}
						className="flex items-center justify-between rounded-lg bg-surface-raised px-4 py-3"
					>
						<div className="flex items-center gap-3">
							{service.status === "checking" && (
								<Loader2 className="h-5 w-5 animate-spin text-text-muted" />
							)}
							{service.status === "connected" && (
								<CheckCircle className="h-5 w-5 text-accent-teal" />
							)}
							{service.status === "error" && <XCircle className="h-5 w-5 text-accent-red" />}
							<span className="text-sm font-medium text-text-primary">{service.name}</span>
						</div>
						<span className="text-xs text-text-muted">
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
