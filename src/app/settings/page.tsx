import { Settings } from "lucide-react";
import type { Metadata } from "next";
import { DataExport } from "./data-export";
import { IntegrationStatus } from "./integration-status";
import { SyncStatus } from "./sync-status";
import { TraktImport } from "./trakt-import";

export const metadata: Metadata = {
	title: "Settings",
	description: "CineVault settings and data import",
};

export default function SettingsPage() {
	return (
		<div className="mx-auto max-w-3xl px-4 py-6 md:px-8">
			<div className="mb-8 flex items-center gap-3">
				<Settings className="h-6 w-6 text-accent-purple" />
				<h1 className="font-heading text-2xl font-bold text-text-primary">Settings</h1>
			</div>

			<div className="space-y-8">
				<IntegrationStatus />
				<TraktImport />
				<SyncStatus />
				<DataExport />
			</div>
		</div>
	);
}
