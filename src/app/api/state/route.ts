import { NextResponse, connection } from "next/server";
import { getState } from "@/modules/database-backend/store";

export async function GET() {
  await connection();
  try {
    return NextResponse.json(await getState(), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to load chain state." },
      { status: 500 },
    );
  }
}
