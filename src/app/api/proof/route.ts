import { NextResponse } from "next/server";
import { verifyProofBundle } from "@/modules/blockchain-core/blockchain";
import type { ProofBundle, ProofResult } from "@/lib/types";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as ProofBundle | null;
  const certificate = body?.certificate;
  if (
    !body ||
    body.type !== "certchain-proof-bundle" ||
    !certificate ||
    typeof certificate.id !== "string" ||
    typeof certificate.hash !== "string" ||
    typeof body.expectedPreviousHash !== "string"
  ) {
    return NextResponse.json(
      { error: "That is not a CertChain proof bundle. Export one from a verification result first." },
      { status: 400 },
    );
  }
  const checks = verifyProofBundle({
    certificate,
    expectedPreviousHash: body.expectedPreviousHash,
  });
  const cryptoOk = checks.hashMatches && checks.merkleMatches && checks.chainLinkIntact && checks.signatureValid;
  const verdict = !cryptoOk ? "fake" : checks.statusActive ? "verified" : "revoked";
  const result: ProofResult = {
    verdict,
    checks,
    certificate,
    exportedAt: body.exportedAt ?? null,
    checkedAt: new Date().toISOString(),
    message: cryptoOk
      ? `Proof bundle checks recomputed from the bundle alone. Status is as exported${body.exportedAt ? ` on ${body.exportedAt}` : ""}, re-verify live for current status.`
      : "Proof bundle failed cryptographic checks. A field in the bundle was edited after export.",
  };
  return NextResponse.json(result);
}
