"use client";

import { Download, Upload } from "lucide-react";
import { useRef, useState } from "react";

const DATA_KEYS = ["cinevault-diary", "cinevault-tv-progress", "cinevault-list-snapshots"] as const;

export function DataExport() {
	const [importStatus, setImportStatus] = useState<string | null>(null);
	const fileInputRef = useRef<HTMLInputElement>(null);

	function handleExport() {
		const data: Record<string, unknown> = {};
		for (const key of DATA_KEYS) {
			const raw = localStorage.getItem(key);
			if (raw) {
				try {
					data[key] = JSON.parse(raw);
				} catch {
					data[key] = raw;
				}
			}
		}

		const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
		const url = URL.createObjectURL(blob);
		const a = document.createElement("a");
		a.href = url;
		a.download = `cinevault-export-${new Date().toISOString().split("T")[0]}.json`;
		a.click();
		URL.revokeObjectURL(url);
	}

	function handleImport(event: React.ChangeEvent<HTMLInputElement>) {
		const file = event.target.files?.[0];
		if (!file) return;

		const reader = new FileReader();
		reader.onload = (e) => {
			try {
				const data = JSON.parse(e.target?.result as string) as Record<string, unknown>;
				let count = 0;
				for (const key of DATA_KEYS) {
					if (data[key]) {
						localStorage.setItem(key, JSON.stringify(data[key]));
						count++;
					}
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
					className="inline-flex items-center gap-2 rounded-[10px] bg-accent-purple/10 px-5 py-2.5 text-[13px] font-semibold text-accent-purple transition-all duration-200 hover:bg-accent-purple/20"
				>
					<Download className="h-4 w-4" />
					Export All Data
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
