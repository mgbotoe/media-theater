import { ImageResponse } from "next/og";
import { getSession, getSessionCards } from "@/lib/db/vote-helpers";

export const runtime = "edge";
export const alt = "Vote Night";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OgImage({ params }: { params: Promise<{ id: string }> }) {
	const { id } = await params;
	const session = await getSession(id);
	const cards = session ? await getSessionCards(id) : [];

	const title = session?.title ?? "Vote Night";
	const cardCount = cards.length;
	const status = session?.status === "closed" ? "Voting Closed" : "Vote Now!";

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
			{/* Film strip top */}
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
			{/* Film strip bottom */}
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
					left: "20%",
					width: 300,
					height: 300,
					borderRadius: "50%",
					background: "radial-gradient(circle, rgba(139,92,246,0.15), transparent)",
					filter: "blur(60px)",
				}}
			/>
			<div
				style={{
					position: "absolute",
					top: "25%",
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
				CineVault Vote Night
			</div>

			{/* Title */}
			<div
				style={{
					fontSize: 56,
					fontWeight: 800,
					color: "#ffffff",
					lineHeight: 1.1,
					textAlign: "center",
					maxWidth: 900,
					marginBottom: 16,
				}}
			>
				{title}
			</div>

			{/* Status */}
			<div
				style={{
					fontSize: 20,
					color: session?.status === "closed" ? "#a0a0c0" : "#34d1bf",
					marginBottom: 24,
				}}
			>
				{status}
			</div>

			{/* Stats */}
			<div style={{ display: "flex", gap: 24, alignItems: "center" }}>
				<div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
					<div style={{ fontSize: 36, fontWeight: 800, color: "#e0a82e" }}>{cardCount}</div>
					<div
						style={{
							fontSize: 12,
							color: "#888",
							textTransform: "uppercase" as const,
							letterSpacing: 1,
						}}
					>
						picks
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
