"use client";

import { useState } from "react";
import { useAuth } from "@/lib/hooks/use-auth";

interface Arc {
	id: string;
	tmdbId: number;
	name: string;
	startEpisode: number;
	endEpisode: number;
	description: string;
	isFiller: number;
	sortOrder: number;
	source: string;
	updatedAt: number;
}

interface ArcEditModalProps {
	arc: Arc;
	onClose: () => void;
	onSaved: (updatedArc: Arc) => void;
}

/**
 * Modal form for editing arc metadata (name, episode range, description, filler flag).
 * Only shown to authenticated users. Submits a PUT to /api/ai/arcs.
 */
export function ArcEditModal({ arc, onClose, onSaved }: ArcEditModalProps) {
	const { token } = useAuth();

	const [name, setName] = useState(arc.name);
	const [startEpisode, setStartEpisode] = useState(arc.startEpisode);
	const [endEpisode, setEndEpisode] = useState(arc.endEpisode);
	const [description, setDescription] = useState(arc.description);
	const [isFiller, setIsFiller] = useState(arc.isFiller === 1);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState<string | null>(null);

	async function handleSave() {
		if (!token) return;
		setSaving(true);
		setError(null);

		try {
			const res = await fetch("/api/ai/arcs", {
				method: "PUT",
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${token}`,
				},
				body: JSON.stringify({
					arcId: arc.id,
					updates: { name, startEpisode, endEpisode, description, isFiller },
				}),
			});

			if (!res.ok) {
				const data = await res.json().catch(() => ({}));
				setError((data as { error?: string }).error ?? "Failed to save");
				return;
			}

			onSaved({ ...arc, name, startEpisode, endEpisode, description, isFiller: isFiller ? 1 : 0 });
			onClose();
		} catch {
			setError("Network error — please try again");
		} finally {
			setSaving(false);
		}
	}

	return (
		<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
			<div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-xl">
				<h2 className="mb-4 font-heading text-lg font-bold text-text-primary">Edit Arc</h2>

				<div className="space-y-3">
					<div>
						<label
							className="mb-1 block text-xs font-medium text-text-secondary"
							htmlFor="arc-name"
						>
							Arc Name
						</label>
						<input
							id="arc-name"
							type="text"
							value={name}
							onChange={(e) => setName(e.target.value)}
							className="w-full rounded-lg border border-border bg-surface-raised px-3 py-2 text-sm text-text-primary outline-none focus:border-purple-500"
						/>
					</div>

					<div className="grid grid-cols-2 gap-3">
						<div>
							<label
								className="mb-1 block text-xs font-medium text-text-secondary"
								htmlFor="arc-start"
							>
								Start Episode
							</label>
							<input
								id="arc-start"
								type="number"
								min={1}
								value={startEpisode}
								onChange={(e) => setStartEpisode(Number(e.target.value))}
								className="w-full rounded-lg border border-border bg-surface-raised px-3 py-2 text-sm text-text-primary outline-none focus:border-purple-500"
							/>
						</div>
						<div>
							<label
								className="mb-1 block text-xs font-medium text-text-secondary"
								htmlFor="arc-end"
							>
								End Episode
							</label>
							<input
								id="arc-end"
								type="number"
								min={1}
								value={endEpisode}
								onChange={(e) => setEndEpisode(Number(e.target.value))}
								className="w-full rounded-lg border border-border bg-surface-raised px-3 py-2 text-sm text-text-primary outline-none focus:border-purple-500"
							/>
						</div>
					</div>

					<div>
						<label
							className="mb-1 block text-xs font-medium text-text-secondary"
							htmlFor="arc-description"
						>
							Description
						</label>
						<textarea
							id="arc-description"
							value={description}
							onChange={(e) => setDescription(e.target.value)}
							rows={2}
							className="w-full resize-none rounded-lg border border-border bg-surface-raised px-3 py-2 text-sm text-text-primary outline-none focus:border-purple-500"
						/>
					</div>

					<label className="flex cursor-pointer items-center gap-2">
						<input
							type="checkbox"
							checked={isFiller}
							onChange={(e) => setIsFiller(e.target.checked)}
							className="h-4 w-4 accent-purple-500"
						/>
						<span className="text-sm text-text-secondary">Mark as filler arc</span>
					</label>
				</div>

				{error && <p className="mt-3 text-xs text-red-400">{error}</p>}

				<div className="mt-5 flex justify-end gap-2">
					<button
						type="button"
						onClick={onClose}
						className="rounded-lg px-4 py-2 text-sm text-text-secondary transition-colors hover:bg-surface-raised"
					>
						Cancel
					</button>
					<button
						type="button"
						onClick={handleSave}
						disabled={saving}
						className="rounded-lg bg-purple-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-purple-700 disabled:opacity-50"
					>
						{saving ? "Saving..." : "Save Changes"}
					</button>
				</div>
			</div>
		</div>
	);
}
