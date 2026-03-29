"use client";

import { Download, Upload } from "lucide-react";
import { useRef, useState } from "react";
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
		<section className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-5 md:p-6">
			<h2 className="mb-4 font-heading text-lg font-semibold text-text-primary">Data Management</h2>
			<div className="flex flex-wrap gap-3">
				<button
					type="button"
					onClick={handleExport}
					disabled={exporting}
					className="inline-flex items-center gap-2 rounded-[10px] bg-accent-purple/10 px-5 py-2.5 text-[13px] font-semibold text-accent-purple transition-all duration-200 hover:bg-accent-purple/20 disabled:opacity-50"
				>
					<Download className="h-4 w-4" />
					{exporting ? "Exporting..." : "Export All Data"}
				</button>
				<button
					type="button"
					onClick={() => fileInputRef.current?.click()}
					className="inline-flex items-center gap-2 rounded-[10px] border border-white/[0.08] bg-white/[0.06] px-5 py-2.5 text-[13px] font-semibold text-text-primary transition-all duration-200 hover:bg-white/10"
				>
					<Upload className="h-4 w-4" />
					Import Data
				</button>
				<input
					ref={fileInputRef}
					type="file"
					accept=".json"
					className="hidden"
					onChange={handleImport}
				/>
			</div>
			{importStatus && <p className="mt-3 text-sm text-accent-teal">{importStatus}</p>}
		</section>
	);
}
