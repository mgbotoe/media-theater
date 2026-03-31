import { ImageResponse } from "next/og";
import { getCard } from "@/lib/db/vote-helpers";

export const runtime = "edge";
export const alt = "Convince Me";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OgImage({ params }: { params: Promise<{ id: string }> }) {
	const { id } = await params;
	const card = await getCard(id);

	const title = card?.title ?? "Convince Me";
	const pitch = card?.pitch ?? "";
	const year = card?.year ?? "";
	const score = card?.score;

	return new ImageResponse(
		<div
			style={{
				width: "100%",
				height: "100%",
				display: "flex",
				flexDirection: "column",
				alignItems: "center",
				justifyContent: "center",
				background: "linear-gradient(135deg, #0a0a1a 0%, #1a0a2e 50%, #0a0a1a 100%)",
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
					top: "20%",
					left: "15%",
					width: 350,
					height: 350,
					borderRadius: "50%",
					background: "radial-gradient(circle, rgba(139,92,246,0.15), transparent)",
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
				Someone thinks you should watch
			</div>

			{/* Title */}
			<div
				style={{
					fontSize: 64,
					fontWeight: 800,
					color: "#ffffff",
					lineHeight: 1.1,
					textAlign: "center",
					maxWidth: 900,
					marginBottom: 8,
				}}
			>
				{title}
			</div>

			{/* Year + Score */}
			<div style={{ display: "flex", gap: 16, marginBottom: 24, alignItems: "center" }}>
				{year && <div style={{ fontSize: 20, color: "#a0a0c0" }}>{year}</div>}
				{score !== null && score !== undefined && (
					<>
						<div style={{ width: 1, height: 20, background: "rgba(255,255,255,0.1)" }} />
						<div style={{ fontSize: 20, fontWeight: 700, color: "#34d1bf" }}>{score}%</div>
					</>
				)}
			</div>

			{/* Pitch */}
			{pitch && (
				<div
					style={{
						fontSize: 18,
						color: "#c0c0d0",
						fontStyle: "italic",
						textAlign: "center",
						maxWidth: 700,
						lineHeight: 1.5,
					}}
				>
					"{pitch}"
				</div>
			)}

			{/* Domain */}
			<div style={{ position: "absolute", bottom: 42, fontSize: 13, color: "#444" }}>
				media-theater.vercel.app
			</div>
		</div>,
		{ ...size },
	);
}
