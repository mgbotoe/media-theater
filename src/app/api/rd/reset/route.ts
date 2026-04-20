import { sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/lib/db/client";

export async function POST() {
	try {
		const result = await db.run(
			sql`UPDATE enrichment_cache SET rd_available = NULL, rd_checked_at = NULL`,
		);
		return NextResponse.json({
			success: true,
			rowsAffected: result.rowsAffected,
		});
	} catch (error) {
		console.error("RD reset error:", error);
		return NextResponse.json({ success: false, error: String(error) }, { status: 500 });
	}
}
