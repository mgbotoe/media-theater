import { and, eq, isNull } from "drizzle-orm";
import { ImageResponse } from "next/og";
import { getPublicUserId } from "@/lib/db/auth";
import { db } from "@/lib/db/client";
import { diaryEntries } from "@/lib/db/schema";

export const runtime = "edge";
export const alt = "CineVault Stats";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OgImage() {
	const userId = getPublicUserId();

	let totalPlays = 0;
	let movieCount = 0;
	let tvCount = 0;

	if (userId) {
		try {
			const entries = await db
				.select()
				.from(diaryEntries)
				.where(and(eq(diaryEntries.userId, userId), isNull(diaryEntries.deletedAt)))
				.all();

			totalPlays = entries.length;
			movieCount = entries.filter((e) => e.mediaType === "movie").length;
			tvCount = entries.filter((e) => e.mediaType === "tv").length;
		} catch {
			/* fallback */
		}
	}

	const totalHours = Math.round((totalPlays * 45) / 60);

	return new ImageResponse(
		<div
			style={{
				width: "100%",
				height: "100%",
				display: "flex",
				flexDirection: "column",
				alignItems: "center",
				justifyContent: "center",
				background: "linear-gradient(135deg, #0a0a1a 0%, #12122a 50%, #0a0a1a 100%)",
				fontFamily: "system-ui, sans-serif",
			}}
		>
			{/* Film strips */}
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

			{/* Glows */}
			<div
				style={{
					position: "absolute",
					top: "25%",
					left: "15%",
					width: 350,
					height: 350,
					borderRadius: "50%",
					background: "radial-gradient(circle, rgba(139,92,246,0.12), transparent)",
					filter: "blur(60px)",
				}}
			/>
			<div
				style={{
					position: "absolute",
					top: "25%",
					right: "15%",
					width: 350,
					height: 350,
					borderRadius: "50%",
					background: "radial-gradient(circle, rgba(52,209,191,0.08), transparent)",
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
					marginBottom: 20,
				}}
			>
				Your CineVault
			</div>

			{/* Hours */}
			<div
				style={{ fontSize: 120, fontWeight: 800, color: "#ffffff", lineHeight: 1, marginBottom: 4 }}
			>
				{totalHours.toLocaleString()}
			</div>
			<div style={{ fontSize: 24, color: "#a0a0c0", marginBottom: 32 }}>hours in other worlds</div>

			{/* Accent line */}
			<div
				style={{ width: 80, height: 3, background: "#8B5CF6", borderRadius: 2, marginBottom: 32 }}
			/>

			{/* Stats row */}
			<div style={{ display: "flex", gap: 48, alignItems: "center" }}>
				<div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
					<div style={{ fontSize: 32, fontWeight: 800, color: "#e0a82e" }}>
						{movieCount.toLocaleString()}
					</div>
					<div
						style={{
							fontSize: 12,
							color: "#888",
							textTransform: "uppercase" as const,
							letterSpacing: 1,
						}}
					>
						movies
					</div>
				</div>
				<div style={{ width: 1, height: 36, background: "rgba(255,255,255,0.08)" }} />
				<div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
					<div style={{ fontSize: 32, fontWeight: 800, color: "#34d1bf" }}>
						{tvCount.toLocaleString()}
					</div>
					<div
						style={{
							fontSize: 12,
							color: "#888",
							textTransform: "uppercase" as const,
							letterSpacing: 1,
						}}
					>
						episodes
					</div>
				</div>
				<div style={{ width: 1, height: 36, background: "rgba(255,255,255,0.08)" }} />
				<div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
					<div style={{ fontSize: 32, fontWeight: 800, color: "#ffffff" }}>
						{totalPlays.toLocaleString()}
					</div>
					<div
						style={{
							fontSize: 12,
							color: "#888",
							textTransform: "uppercase" as const,
							letterSpacing: 1,
						}}
					>
						total plays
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
