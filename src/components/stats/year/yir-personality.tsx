import { Sparkles } from "lucide-react";

import { AnimateIn } from "@/components/ui/animate-in";

interface AiReview {
	personality_type: string;
	one_liner?: string;
	deep_read?: string;
	superlatives?: string[];
	prediction?: string;
	/** Legacy fields from old format */
	narrative?: string;
	fun_facts?: string[];
}

interface YirPersonalityProps {
	aiReview: AiReview | null;
	aiLoading: boolean;
	entryCount: number;
	accent: string;
	year: number;
	onRetry: () => void;
}

export function YirPersonality({
	aiReview,
	aiLoading,
	entryCount,
	accent,
	year,
	onRetry,
}: YirPersonalityProps) {
	// Detect if this is the new structured format or legacy
	const isNewFormat = aiReview?.one_liner || aiReview?.deep_read;

	return (
		<AnimateIn>
			<section className="mx-auto max-w-[1400px] px-4 pt-10 md:pt-16 md:px-12">
				{aiLoading ? (
					<div className="flex flex-col items-center gap-3 py-16 text-center">
						<Sparkles className="h-10 w-10 animate-pulse" style={{ color: accent }} />
						<p className="text-sm text-text-muted">AI is analyzing your {year}...</p>
					</div>
				) : aiReview ? (
					<div
						className="rounded-3xl border px-6 py-10 text-center md:px-16 md:py-16"
						style={{ borderColor: `${accent}20`, background: `${accent}05` }}
					>
						<Sparkles className="mx-auto mb-4 h-10 w-10" style={{ color: accent }} />
						<p
							className="text-[11px] font-semibold uppercase tracking-[2px]"
							style={{ color: accent }}
						>
							Your {year} Personality
						</p>
						<h2 className="mt-3 font-heading text-4xl font-bold text-text-primary md:text-5xl">
							{aiReview.personality_type}
						</h2>

						{isNewFormat ? (
							<>
								{/* One-liner */}
								{aiReview.one_liner && (
									<p
										className="mx-auto mt-4 max-w-xl text-lg italic text-text-secondary"
										style={{ color: accent }}
									>
										"{aiReview.one_liner}"
									</p>
								)}

								{/* Deep read */}
								{aiReview.deep_read && (
									<p className="mx-auto mt-5 max-w-2xl text-base leading-[1.8] text-text-secondary">
										{aiReview.deep_read}
									</p>
								)}

								{/* Superlatives — staggered entrance */}
								{aiReview.superlatives && aiReview.superlatives.length > 0 && (
									<div className="mx-auto mt-8 max-w-lg space-y-2.5">
										{aiReview.superlatives.map((award, i) => (
											<p
												key={award}
												className="text-sm text-text-muted"
												style={{ animation: `fadeUp 0.4s ease-out ${0.3 + i * 0.12}s both` }}
											>
												<span style={{ color: accent }}>🏆</span> {award}
											</p>
										))}
									</div>
								)}

								{/* Prediction — delayed entrance */}
								{aiReview.prediction && (
									<div
										className="mx-auto mt-6 max-w-md rounded-2xl border border-white/[0.06] bg-white/[0.03] p-4 transition-colors duration-300 hover:bg-white/[0.06]"
										style={{
											animation: `fadeUp 0.5s ease-out ${0.3 + (aiReview.superlatives?.length ?? 0) * 0.12 + 0.2}s both`,
										}}
									>
										<p className="text-[10px] font-semibold uppercase tracking-wider text-text-muted">
											Prediction
										</p>
										<p className="mt-1 text-sm text-text-secondary">{aiReview.prediction}</p>
									</div>
								)}
							</>
						) : (
							/* Legacy format fallback */
							<>
								{aiReview.narrative && (
									<p className="mx-auto mt-5 max-w-2xl text-base leading-[1.8] text-text-secondary">
										{aiReview.narrative}
									</p>
								)}
								{aiReview.fun_facts && aiReview.fun_facts.length > 0 && (
									<div className="mx-auto mt-8 max-w-lg space-y-2.5">
										{aiReview.fun_facts.map((fact) => (
											<p key={fact} className="text-sm text-text-muted">
												<span style={{ color: accent }}>✦</span> {fact}
											</p>
										))}
									</div>
								)}
							</>
						)}
					</div>
				) : entryCount >= 5 ? (
					<div className="text-center">
						<button
							type="button"
							onClick={onRetry}
							className="inline-flex items-center gap-2 rounded-[14px] px-6 py-3 text-sm font-semibold transition-all duration-200"
							style={{
								background: `${accent}15`,
								color: accent,
								border: `1px solid ${accent}30`,
							}}
						>
							<Sparkles className="h-4 w-4" />
							Generate AI Review
						</button>
					</div>
				) : null}
			</section>
		</AnimateIn>
	);
}
