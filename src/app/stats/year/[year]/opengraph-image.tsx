import { and, eq, isNull } from "drizzle-orm";
import { ImageResponse } from "next/og";
import { getPublicUserId } from "@/lib/db/auth";
import { db } from "@/lib/db/client";
import { aiCache, diaryEntries } from "@/lib/db/schema";

export const runtime = "edge";
export const alt = "Year in Review";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OgImage({ params }: { params: Promise<{ year: string }> }) {
	const { year } = await params;
	const yearNum = Number(year);
	const userId = getPublicUserId();

	let totalPlays = 0;
	let totalHours = 0;
	const topGenres: string[] = [];
	let personalityType = "Cinephile";

	if (userId) {
		try {
			// Get diary entries for this year
			const entries = await db
				.select()
				.from(diaryEntries)
				.where(and(eq(diaryEntries.userId, userId), isNull(diaryEntries.deletedAt)))
				.all();

			const yearEntries = entries.filter((e) => new Date(e.watchedAt).getFullYear() === yearNum);
			totalPlays = yearEntries.length;
			totalHours = Math.round((totalPlays * 45) / 60); // rough estimate

			// Get AI personality from cache
			const cached = await db
				.select()
				.from(aiCache)
				.where(eq(aiCache.key, `year-review-${year}`))
				.get();
			if (cached) {
				try {
					const data = JSON.parse(cached.data);
					if (data.personality_type) personalityType = data.personality_type;
				} catch {
					/* ignore */
				}
			}

			// Simple genre counting from entry titles isn't available,
			// but we can show the count
		} catch {
			/* fallback to defaults */
		}
	}

	return new ImageResponse(
		<div
			style={{
				width: "100%",
				height: "100%",
				display: "flex",
				flexDirection: "column",
				alignItems: "center",
				justifyContent: "center",
				background: "linear-gradient(135deg, #0a0a1a 0%, #1a1035 50%, #0a0a1a 100%)",
				fontFamily: "system-ui, sans-serif",
			}}
		>
			{/* Top film strip */}
			<div
				style={{
					position: "absolute",
					top: 0,
					left: 0,
					right: 0,
					height: 28,
					display: "flex",
					background: "#0f0f25",
				}}
			>
				{Array.from({ length: 30 }).map((_, i) => (
					<div
						key={i}
						style={{
							width: 24,
							height: 14,
							margin: "7px 8px",
							borderRadius: 2,
							background: "#0a0a1a",
						}}
					/>
				))}
			</div>

			{/* Bottom film strip */}
			<div
				style={{
					position: "absolute",
					bottom: 0,
					left: 0,
					right: 0,
					height: 28,
					display: "flex",
					background: "#0f0f25",
				}}
			>
				{Array.from({ length: 30 }).map((_, i) => (
					<div
						key={i}
						style={{
							width: 24,
							height: 14,
							margin: "7px 8px",
							borderRadius: 2,
							background: "#0a0a1a",
						}}
					/>
				))}
			</div>

			{/* Purple glow */}
			<div
				style={{
					position: "absolute",
					top: "30%",
					left: "20%",
					width: 300,
					height: 300,
					borderRadius: "50%",
					background: "radial-gradient(circle, rgba(139,92,246,0.15), transparent)",
					filter: "blur(60px)",
				}}
			/>

			{/* Teal glow */}
			<div
				style={{
					position: "absolute",
					top: "30%",
					right: "20%",
					width: 300,
					height: 300,
					borderRadius: "50%",
					background: "radial-gradient(circle, rgba(52,209,191,0.1), transparent)",
					filter: "blur(60px)",
				}}
			/>

			{/* Label */}
			<div
				style={{
					fontSize: 14,
					fontWeight: 600,
					letterSpacing: 3,
					textTransform: "uppercase" as const,
					color: "#8B5CF6",
					marginBottom: 16,
				}}
			>
				CineVault · Year in Review
			</div>

			{/* Year */}
			<div
				style={{ fontSize: 140, fontWeight: 800, color: "#ffffff", lineHeight: 1, marginBottom: 8 }}
			>
				{year}
			</div>

			{/* Personality type */}
			<div style={{ fontSize: 32, fontWeight: 700, color: "#a78bfa", marginBottom: 24 }}>
				{personalityType}
			</div>

			{/* Stats row */}
			<div style={{ display: "flex", gap: 48, alignItems: "center" }}>
				<div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
					<div style={{ fontSize: 36, fontWeight: 800, color: "#ffffff" }}>{totalPlays}</div>
					<div
						style={{
							fontSize: 13,
							color: "#888",
							textTransform: "uppercase" as const,
							letterSpacing: 1,
						}}
					>
						plays
					</div>
				</div>
				<div style={{ width: 1, height: 40, background: "rgba(255,255,255,0.1)" }} />
				<div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
					<div style={{ fontSize: 36, fontWeight: 800, color: "#ffffff" }}>{totalHours}</div>
					<div
						style={{
							fontSize: 13,
							color: "#888",
							textTransform: "uppercase" as const,
							letterSpacing: 1,
						}}
					>
						hours
					</div>
				</div>
			</div>

			{/* Domain */}
			<div style={{ position: "absolute", bottom: 42, fontSize: 13, color: "#444" }}>
				media-theater.vercel.app
			</div>
		</div>,
		{ ...size },
	);
}
