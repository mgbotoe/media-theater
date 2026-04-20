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
			{/* Page head — eyebrow + serif H1 per component-patterns §1 */}
			<div className="mb-10">
				<div className="eyebrow mb-3">
					<span className="num">/01/</span> SETTINGS
				</div>
				<h1 className="font-serif text-4xl font-medium leading-none tracking-tight text-ink md:text-5xl">
					Your <em className="italic text-brand-ink">settings.</em>
				</h1>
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
