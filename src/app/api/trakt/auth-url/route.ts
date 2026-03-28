import { NextResponse } from "next/server";

export async function GET() {
	const clientId = process.env.TRAKT_CLIENT_ID;
	if (!clientId) {
		return new NextResponse("Trakt not configured", { status: 503 });
	}
	return new NextResponse(clientId);
}
