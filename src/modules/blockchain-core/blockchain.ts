import { createHash, generateKeyPairSync, sign, verify, createPublicKey, createPrivateKey, type KeyObject } from "node:crypto";
import type {
  CertificateInput,
  CertificateRecord,
  VerificationChecks,
} from "@/lib/types";

/**
 * Module 2: Blockchain Core Engine (Husnain Ayyub)
 *
 * Ported from Abdullah's Information Security OEL blockchain prototype
 * (SHA-256, proof of work, previous-hash linking, is_chain_valid,
 * tampering detection), extended with a Merkle root over the
 * certificate fields and an Ed25519 issuer signature.
 */

export const DIFFICULTY = 2;

export function sha256(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

export const GENESIS_HASH = sha256("CertChain Genesis Block - Lahore Garrison University");

/** Fields that are sealed inside the block. Order matters for hashing. */
export function certificateFields(input: CertificateInput & { id: string }): string[] {
  return [
    input.id,
    input.studentName.trim(),
    input.rollNumber.trim().toUpperCase(),
    input.degree.trim(),
    input.department.trim(),
    input.cgpa.trim(),
    input.issueDate.trim(),
    input.university.trim(),
  ];
}

/** Merkle root over the certificate fields, pairwise SHA-256. */
export function merkleRoot(fields: string[]): string {
  if (fields.length === 0) return sha256("");
  let level = fields.map((field) => sha256(field));
  while (level.length > 1) {
    const next: string[] = [];
    for (let i = 0; i < level.length; i += 2) {
      const left = level[i];
      const right = level[i + 1] ?? left;
      next.push(sha256(left + right));
    }
    level = next;
  }
  return level[0];
}

export function computeBlockHash(params: {
  blockIndex: number;
  timestamp: string;
  merkleRoot: string;
  previousHash: string;
  nonce: number;
}): string {
  return sha256(
    [
      params.blockIndex,
      params.timestamp,
      params.merkleRoot,
      params.previousHash,
      params.nonce,
    ].join("|"),
  );
}

export function makeCertificateId(input: CertificateInput, timestamp: string): string {
  const digest = sha256(
    `${input.rollNumber.toUpperCase()}|${input.studentName}|${input.degree}|${timestamp}`,
  );
  const year = (input.issueDate || timestamp).slice(0, 4) || "2026";
  return `CC-${year}-${digest.slice(0, 8).toUpperCase()}`;
}

export interface IssuerKeys {
  privateKey: KeyObject;
  publicKeyBase64: string;
}

export function createIssuerKeys(privateKeyPem?: string): IssuerKeys {
  if (privateKeyPem) {
    const privateKey = createPrivateKey(privateKeyPem);
    const publicKey = createPublicKey(privateKey);
    return {
      privateKey,
      publicKeyBase64: publicKey.export({ type: "spki", format: "der" }).toString("base64"),
    };
  }
  const { privateKey, publicKey } = generateKeyPairSync("ed25519");
  return {
    privateKey,
    publicKeyBase64: publicKey.export({ type: "spki", format: "der" }).toString("base64"),
  };
}

export function signHash(hash: string, privateKey: KeyObject): string {
  return sign(null, Buffer.from(hash, "utf8"), privateKey).toString("base64");
}

export function verifySignature(
  hash: string,
  signatureBase64: string,
  publicKeyBase64: string,
): boolean {
  try {
    const publicKey = createPublicKey({
      key: Buffer.from(publicKeyBase64, "base64"),
      type: "spki",
      format: "der",
    });
    return verify(null, Buffer.from(hash, "utf8"), publicKey, Buffer.from(signatureBase64, "base64"));
  } catch {
    return false;
  }
}

/**
 * Mine a new block for a certificate: keep increasing the nonce until
 * the block hash starts with DIFFICULTY leading zeroes, exactly like
 * the OEL proof of work loop.
 */
export function mineCertificate(params: {
  input: CertificateInput;
  blockIndex: number;
  previousHash: string;
  issuerKeys: IssuerKeys;
  issuer: string;
  timestamp?: string;
}): CertificateRecord {
  const timestamp = params.timestamp ?? new Date().toISOString();
  const id = makeCertificateId(params.input, timestamp);
  const root = merkleRoot(certificateFields({ ...params.input, id }));
  const target = "0".repeat(DIFFICULTY);
  let nonce = 0;
  let hash = computeBlockHash({
    blockIndex: params.blockIndex,
    timestamp,
    merkleRoot: root,
    previousHash: params.previousHash,
    nonce,
  });
  while (!hash.startsWith(target)) {
    nonce += 1;
    hash = computeBlockHash({
      blockIndex: params.blockIndex,
      timestamp,
      merkleRoot: root,
      previousHash: params.previousHash,
      nonce,
    });
  }
  return {
    ...params.input,
    rollNumber: params.input.rollNumber.trim().toUpperCase(),
    id,
    status: "active",
    revokeReason: null,
    revokedAt: null,
    blockIndex: params.blockIndex,
    timestamp,
    previousHash: params.previousHash,
    hash,
    nonce,
    difficulty: DIFFICULTY,
    merkleRoot: root,
    signature: signHash(hash, params.issuerKeys.privateKey),
    issuerPublicKey: params.issuerKeys.publicKeyBase64,
    issuer: params.issuer,
  };
}

/** Recompute every security check for one certificate against the chain. */
export function checkCertificate(
  record: CertificateRecord,
  chain: CertificateRecord[],
): VerificationChecks {
  const recomputedRoot = merkleRoot(certificateFields(record));
  const recomputedHash = computeBlockHash({
    blockIndex: record.blockIndex,
    timestamp: record.timestamp,
    merkleRoot: recomputedRoot,
    previousHash: record.previousHash,
    nonce: record.nonce,
  });
  const sorted = [...chain].sort((a, b) => a.blockIndex - b.blockIndex);
  const position = sorted.findIndex((item) => item.id === record.id);
  const expectedPrevious =
    position <= 0 ? GENESIS_HASH : sorted[position - 1].hash;
  return {
    exists: true,
    hashMatches: recomputedHash === record.hash,
    chainLinkIntact: record.previousHash === expectedPrevious,
    signatureValid: verifySignature(record.hash, record.signature, record.issuerPublicKey),
    merkleMatches: recomputedRoot === record.merkleRoot,
    statusActive: record.status === "active",
  };
}

/** Whole-chain validation, the is_chain_valid of the OEL. */
export function isChainValid(chain: CertificateRecord[]): boolean {
  const sorted = [...chain].sort((a, b) => a.blockIndex - b.blockIndex);
  let expectedPrevious = GENESIS_HASH;
  for (const record of sorted) {
    const checks = checkCertificate(record, sorted);
    if (record.previousHash !== expectedPrevious) return false;
    if (!checks.hashMatches || !checks.merkleMatches || !checks.signatureValid) return false;
    if (!record.hash.startsWith("0".repeat(record.difficulty))) return false;
    expectedPrevious = record.hash;
  }
  return true;
}

/**
 * Verify an exported proof bundle without trusting the live database.
 * The bundle carries the sealed block plus the hash it must link to, so
 * hash, Merkle root and signature are recomputed from the bundle alone.
 * Status is the status at export time, which the message states plainly.
 */
export function verifyProofBundle(bundle: {
  certificate: CertificateRecord;
  expectedPreviousHash: string;
}): VerificationChecks {
  const record = bundle.certificate;
  const recomputedRoot = merkleRoot(certificateFields(record));
  const recomputedHash = computeBlockHash({
    blockIndex: record.blockIndex,
    timestamp: record.timestamp,
    merkleRoot: recomputedRoot,
    previousHash: record.previousHash,
    nonce: record.nonce,
  });
  return {
    exists: true,
    hashMatches: recomputedHash === record.hash,
    chainLinkIntact: record.previousHash === bundle.expectedPreviousHash,
    signatureValid: verifySignature(record.hash, record.signature, record.issuerPublicKey),
    merkleMatches: recomputedRoot === record.merkleRoot,
    statusActive: record.status === "active",
  };
}
