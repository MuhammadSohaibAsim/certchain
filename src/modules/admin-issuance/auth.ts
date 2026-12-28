import { createHash, timingSafeEqual } from "node:crypto";

/**
 * Module 4: Admin, Auth and Certificate Issuance
 * (Hafiz Muhammad Hamza Khalid)
 *
 * Registrar passcode checked on the server. On success the API sets an
 * httpOnly cookie holding a hash of the passcode, never the passcode
 * itself. In production this becomes proper registrar accounts with MFA.
 */

export const ADMIN_COOKIE = "certchain-admin";

function adminPasscode(): string {
  return process.env.ADMIN_PASSCODE || "certchain-admin";
}

export function sessionToken(): string {
  return createHash("sha256")
    .update(`${adminPasscode()}|certchain-session-v1`)
    .digest("hex");
}

export function checkPasscode(candidate: string): boolean {
  const expected = Buffer.from(adminPasscode());
  const actual = Buffer.from(candidate ?? "");
  if (expected.length !== actual.length) return false;
  return timingSafeEqual(expected, actual);
}

export function isAdminRequest(request: Request): boolean {
  const cookie = request.headers.get("cookie") ?? "";
  const match = cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${ADMIN_COOKIE}=`));
  if (!match) return false;
  const value = match.slice(ADMIN_COOKIE.length + 1);
  const expected = Buffer.from(sessionToken());
  const actual = Buffer.from(value);
  if (expected.length !== actual.length) return false;
  return timingSafeEqual(expected, actual);
}
