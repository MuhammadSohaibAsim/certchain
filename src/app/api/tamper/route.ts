import { NextResponse } from "next/server";
import { simulateTamper } from "@/modules/database-backend/store";


const FIELDS = ["studentName", "cgpa", "degree", "rollNumber"] as const;

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    id?: string;
    field?: string;
    value?: string;
  };
  const id = String(body.id ?? "").trim();
  const field = FIELDS.find((item) => item === body.field);
  const value = String(body.value ?? "").trim();
  if (!id || !field || !value) {
    return NextResponse.json(
      { error: "Pick a certificate, a field, and a fake value." },
      { status: 400 },
    );
  }
  try {
    return NextResponse.json(await simulateTamper(id, field, value));
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Tamper simulation failed." },
      { status: 500 },
    );
  }
}
