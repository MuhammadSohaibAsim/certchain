import { NextResponse } from "next/server";
import { isAdminRequest } from "@/modules/admin-issuance/auth";
import { setCertificateStatus } from "@/modules/database-backend/store";


export async function POST(request: Request) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: "Registrar login required." }, { status: 401 });
  }
  const body = (await request.json().catch(() => ({}))) as {
    id?: string;
    status?: string;
    reason?: string;
  };
  const id = String(body.id ?? "").trim();
  const status = body.status === "revoked" ? "revoked" : "active";
  const reason = String(body.reason ?? "").trim();
  if (!id) return NextResponse.json({ error: "Missing certificate ID." }, { status: 400 });
  if (status === "revoked" && !reason) {
    return NextResponse.json({ error: "A revocation reason is required." }, { status: 400 });
  }
  try {
    return NextResponse.json(await setCertificateStatus(id, status, reason, "Registrar"));
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Status update failed." },
      { status: 500 },
    );
  }
}
