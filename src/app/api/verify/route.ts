import { NextResponse } from "next/server";
import { verifyCertificate } from "@/modules/database-backend/store";


export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { query?: string };
  const query = String(body.query ?? "").trim();
  if (!query) {
    return NextResponse.json({ error: "Enter a certificate ID or roll number." }, { status: 400 });
  }
  try {
    return NextResponse.json(await verifyCertificate(query));
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Verification failed." },
      { status: 500 },
    );
  }
}
