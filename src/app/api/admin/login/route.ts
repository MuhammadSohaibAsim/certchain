import { NextResponse } from "next/server";
import { ADMIN_COOKIE, checkPasscode, sessionToken } from "@/modules/admin-issuance/auth";
import { addAudit } from "@/modules/database-backend/store";


export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { passcode?: string };
  if (!checkPasscode(String(body.passcode ?? ""))) {
    await addAudit({
      actor: "Unknown",
      action: "Registrar login",
      target: "Admin panel",
      result: "failed",
      details: "Wrong passcode entered.",
    });
    return NextResponse.json({ error: "Wrong passcode." }, { status: 401 });
  }
  await addAudit({
    actor: "Registrar",
    action: "Registrar login",
    target: "Admin panel",
    result: "success",
    details: "Registrar signed in.",
  });
  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_COOKIE, sessionToken(), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 8,
  });
  return response;
}
