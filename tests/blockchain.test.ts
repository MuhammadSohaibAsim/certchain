import { test } from "node:test";
import assert from "node:assert/strict";
import {
  GENESIS_HASH,
  checkCertificate,
  createIssuerKeys,
  isChainValid,
  mineCertificate,
} from "../src/modules/blockchain-core/blockchain";
import type { CertificateInput } from "../src/lib/types";

const keys = createIssuerKeys();

function input(name: string, roll: string): CertificateInput {
  return {
    studentName: name,
    rollNumber: roll,
    degree: "BS Computer Science",
    department: "Computer Science",
    cgpa: "3.50",
    issueDate: "2026-12-21",
    university: "Lahore Garrison University",
  };
}

function buildChain() {
  const first = mineCertificate({
    input: input("Muhammad Abdullah", "FA-2023-BSCS-261"),
    blockIndex: 1,
    previousHash: GENESIS_HASH,
    issuerKeys: keys,
    issuer: "Registrar Office, LGU",
    timestamp: "2026-12-21T09:00:00.000Z",
  });
  const second = mineCertificate({
    input: input("Husnain Ayyub", "FA-2023-BSCS-282"),
    blockIndex: 2,
    previousHash: first.hash,
    issuerKeys: keys,
    issuer: "Registrar Office, LGU",
    timestamp: "2026-12-21T09:01:00.000Z",
  });
  return [first, second];
}

test("mined blocks satisfy proof of work and link to previous hash", () => {
  const [first, second] = buildChain();
  assert.ok(first.hash.startsWith("00"));
  assert.ok(second.hash.startsWith("00"));
  assert.equal(first.previousHash, GENESIS_HASH);
  assert.equal(second.previousHash, first.hash);
});

test("a genuine chain is valid and every check passes", () => {
  const chain = buildChain();
  assert.equal(isChainValid(chain), true);
  const checks = checkCertificate(chain[1], chain);
  assert.deepEqual(checks, {
    exists: true,
    hashMatches: true,
    chainLinkIntact: true,
    signatureValid: true,
    merkleMatches: true,
    statusActive: true,
  });
});

test("editing a certificate name breaks hash and Merkle checks", () => {
  const chain = buildChain();
  const tampered = { ...chain[0], studentName: "Fake Name" };
  const checks = checkCertificate(tampered, [tampered, chain[1]]);
  assert.equal(checks.hashMatches, false);
  assert.equal(checks.merkleMatches, false);
  assert.equal(isChainValid([tampered, chain[1]]), false);
});

test("editing CGPA is detected even if the attacker keeps the old hash", () => {
  const chain = buildChain();
  const tampered = { ...chain[1], cgpa: "4.00" };
  const checks = checkCertificate(tampered, [chain[0], tampered]);
  assert.equal(checks.hashMatches, false);
  assert.equal(checks.signatureValid, true);
});

test("a forged signature fails verification", () => {
  const chain = buildChain();
  const forged = { ...chain[0], signature: Buffer.from("forged").toString("base64") };
  const checks = checkCertificate(forged, [forged, chain[1]]);
  assert.equal(checks.signatureValid, false);
  assert.equal(isChainValid([forged, chain[1]]), false);
});

test("revoked status is reported separately from cryptographic checks", () => {
  const chain = buildChain();
  const revoked = { ...chain[0], status: "revoked" as const, revokeReason: "Degree withdrawn" };
  const checks = checkCertificate(revoked, [revoked, chain[1]]);
  assert.equal(checks.hashMatches, true);
  assert.equal(checks.statusActive, false);
  assert.equal(isChainValid([revoked, chain[1]]), true);
});

test("proof bundle verifies alone and detects edits", async () => {
  const { verifyProofBundle } = await import("../src/modules/blockchain-core/blockchain");
  const chain = buildChain();
  const bundle = { certificate: chain[1], expectedPreviousHash: chain[0].hash };
  const checks = verifyProofBundle(bundle);
  assert.equal(checks.hashMatches, true);
  assert.equal(checks.merkleMatches, true);
  assert.equal(checks.chainLinkIntact, true);
  assert.equal(checks.signatureValid, true);
  const edited = verifyProofBundle({
    certificate: { ...chain[1], cgpa: "4.00" },
    expectedPreviousHash: chain[0].hash,
  });
  assert.equal(edited.hashMatches, false);
  assert.equal(edited.merkleMatches, false);
});
