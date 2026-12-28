import { NextResponse } from "next/server";
import { isAdminRequest } from "@/modules/admin-issuance/auth";

export async function GET(request: Request) {
  return NextResponse.json({ loggedIn: isAdminRequest(request) });
}
