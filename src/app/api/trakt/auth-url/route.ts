import { NextResponse } from "next/server";
import { getTraktAuthUrl } from "@/lib/trakt";

const REDIRECT_URI = "http://localhost:3000/api/trakt/callback";

export async function GET() {
	try {
		const authUrl = getTraktAuthUrl(REDIRECT_URI);
		return NextResponse.json({ url: authUrl });
	} catch {
		return new NextResponse("Trakt not configured", { status: 503 });
	}
}
