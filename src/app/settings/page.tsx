import { Settings } from "lucide-react";
import type { Metadata } from "next";
import { AnimateIn } from "@/components/ui/animate-in";
import { DataExport } from "./data-export";
import { DismissedShows } from "./dismissed-shows";
import { IntegrationStatus } from "./integration-status";
import { SyncStatus } from "./sync-status";
import { TraktImport } from "./trakt-import";

export const metadata: Metadata = {
	title: "Settings",
	description: "CineVault settings and data import",
};

export default function SettingsPage() {
	return (
		<div className="mx-auto max-w-[900px] px-4 py-8 md:px-12">
			{/* Header */}
			<div className="mb-10 flex items-center gap-3">
				<div
					className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-purple/10"
					style={{ boxShadow: "0 0 20px var(--accent-purple-glow)" }}
				>
					<Settings className="h-5 w-5 text-accent-purple" />
				</div>
				<h1 className="font-heading text-2xl font-bold text-text-primary md:text-3xl">Settings</h1>
			</div>

			<div className="space-y-6">
				<AnimateIn>
					<IntegrationStatus />
				</AnimateIn>
				<AnimateIn delay={0.1}>
					<TraktImport />
				</AnimateIn>
				<AnimateIn delay={0.2}>
					<SyncStatus />
				</AnimateIn>
				<AnimateIn delay={0.3}>
					<DismissedShows />
				</AnimateIn>
				<AnimateIn delay={0.4}>
					<DataExport />
				</AnimateIn>
			</div>
		</div>
	);
}
