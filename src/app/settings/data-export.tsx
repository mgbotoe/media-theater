"use client";

import { Download, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/hooks/use-auth";

export function DataExport() {
	const [importStatus, setImportStatus] = useState<string | null>(null);
	const [exporting, setExporting] = useState(false);
	const fileInputRef = useRef<HTMLInputElement>(null);
	const { token, isAuthenticated } = useAuth();

	async function handleExport() {
		if (!isAuthenticated || !token) {
			setImportStatus("Please sign in to export data.");
			return;
		}

		setExporting(true);
		try {
			const headers = { Authorization: `Bearer ${token}` };
			const [diaryRes, tvRes, snapshotsRes] = await Promise.all([
				fetch("/api/sync/diary?since=0", { headers }),
				fetch("/api/sync/tv-progress?since=0", { headers }),
				fetch("/api/sync/list-snapshots?since=0", { headers }),
			]);

			const data: Record<string, unknown> = {};
			if (diaryRes.ok) {
				const { items } = await diaryRes.json();
				data["cinevault-diary"] = items;
			}
			if (tvRes.ok) {
				const { items } = await tvRes.json();
				data["cinevault-tv-progress"] = items;
			}
			if (snapshotsRes.ok) {
				const { items } = await snapshotsRes.json();
				data["cinevault-list-snapshots"] = items;
			}

			const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
			const url = URL.createObjectURL(blob);
			const a = document.createElement("a");
			a.href = url;
			a.download = `cinevault-export-${new Date().toISOString().split("T")[0]}.json`;
			a.click();
			URL.revokeObjectURL(url);
		} catch {
			setImportStatus("Export failed. Please try again.");
		} finally {
			setExporting(false);
		}
	}

	async function handleImport(event: React.ChangeEvent<HTMLInputElement>) {
		const file = event.target.files?.[0];
		if (!file || !isAuthenticated || !token) {
			setImportStatus("Please sign in to import data.");
			return;
		}

		const reader = new FileReader();
		reader.onload = async (e) => {
			try {
				const data = JSON.parse(e.target?.result as string) as Record<string, unknown>;
				const headers = {
					"Content-Type": "application/json",
					Authorization: `Bearer ${token}`,
				};

				let count = 0;

				if (data["cinevault-diary"]) {
					const items = data["cinevault-diary"] as unknown[];
					await fetch("/api/sync/diary", {
						method: "POST",
						headers,
						body: JSON.stringify({ items }),
					});
					count++;
				}

				if (data["cinevault-tv-progress"]) {
					const items = data["cinevault-tv-progress"] as unknown[];
					await fetch("/api/sync/tv-progress", {
						method: "POST",
						headers,
						body: JSON.stringify({ items }),
					});
					count++;
				}

				if (data["cinevault-list-snapshots"]) {
					const items = data["cinevault-list-snapshots"] as unknown[];
					await fetch("/api/sync/list-snapshots", {
						method: "POST",
						headers,
						body: JSON.stringify({ items }),
					});
					count++;
				}

				setImportStatus(
					`Imported ${count} data type${count !== 1 ? "s" : ""}. Reload to see changes.`,
				);
			} catch {
				setImportStatus("Invalid file format.");
			}
		};
		reader.readAsText(file);
	}

	return (
		<section className="border border-rule bg-panel p-5 md:p-6">
			<div className="mb-4">
				<div className="eyebrow mb-1">
					<span className="num">/04/</span> DATA
				</div>
				<h2 className="font-serif text-2xl font-medium text-ink">Data Management</h2>
			</div>
			<div className="flex flex-wrap gap-3">
				<Button variant="primary" onClick={handleExport} disabled={exporting}>
					<Download className="h-4 w-4" />
					{exporting ? "Exporting..." : "Export All Data"}
				</Button>
				<Button variant="outline" onClick={() => fileInputRef.current?.click()}>
					<Upload className="h-4 w-4" />
					Import Data
				</Button>
				<input
					ref={fileInputRef}
					type="file"
					accept=".json"
					className="hidden"
					onChange={handleImport}
				/>
			</div>
			{importStatus && (
				<p className="mt-3 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-dim">
					{importStatus}
				</p>
			)}
		</section>
	);
}
