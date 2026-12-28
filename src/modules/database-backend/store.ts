import {
  GENESIS_HASH,
  checkCertificate,
  createIssuerKeys,
  isChainValid,
  mineCertificate,
  type IssuerKeys,
} from "@/modules/blockchain-core/blockchain";
import type {
  AuditEntry,
  CertificateInput,
  CertificateRecord,
  ChainState,
  VerificationResult,
} from "@/lib/types";

/**
 * Module 3: Database and Backend APIs (Muhammad Sohaib Asim)
 *
 * Two modes behind one interface:
 * - Supabase mode when NEXT_PUBLIC_SUPABASE_URL and
 *   SUPABASE_SERVICE_ROLE_KEY are set. Data persists in Postgres.
 * - Demo mode otherwise. Seeded in-memory chain so the project can
 *   be presented even without database setup. The UI labels the mode.
 */

const ISSUER = "Registrar Office, Lahore Garrison University";

const SEED_INPUTS: Array<CertificateInput & { timestamp: string; revoked?: string }> = [
  { studentName: "Muhammad Abdullah", rollNumber: "FA-2023-BSCS-261", degree: "BS Computer Science", department: "Computer Science", cgpa: "3.52", issueDate: "2026-12-21", university: "Lahore Garrison University", timestamp: "2026-12-20T09:00:00.000Z" },
  { studentName: "Husnain Ayyub", rollNumber: "FA-2023-BSCS-282", degree: "BS Computer Science", department: "Computer Science", cgpa: "3.48", issueDate: "2026-12-21", university: "Lahore Garrison University", timestamp: "2026-12-20T09:01:00.000Z" },
  { studentName: "Hafiz Muhammad Hamza Khalid", rollNumber: "FA-2023-BSCS-283", degree: "BS Computer Science", department: "Computer Science", cgpa: "3.61", issueDate: "2026-12-21", university: "Lahore Garrison University", timestamp: "2026-12-20T09:02:00.000Z" },
  { studentName: "Muneeb Maroof", rollNumber: "FA-2023-BSCS-247", degree: "BS Computer Science", department: "Computer Science", cgpa: "3.44", issueDate: "2026-12-21", university: "Lahore Garrison University", timestamp: "2026-12-20T09:03:00.000Z" },
  { studentName: "Muhammad Sohaib Asim", rollNumber: "FA-2023-BSCS-278", degree: "BS Computer Science", department: "Computer Science", cgpa: "3.57", issueDate: "2026-12-21", university: "Lahore Garrison University", timestamp: "2026-12-20T09:04:00.000Z" },
  { studentName: "Abdul Moeez", rollNumber: "FA-2023-BSCS-276", degree: "BS Computer Science", department: "Computer Science", cgpa: "3.50", issueDate: "2026-12-21", university: "Lahore Garrison University", timestamp: "2026-12-20T09:05:00.000Z" },
  { studentName: "Ayesha Khan", rollNumber: "FA-2023-BSSE-118", degree: "BS Software Engineering", department: "Software Engineering", cgpa: "3.78", issueDate: "2026-12-21", university: "Lahore Garrison University", timestamp: "2026-12-20T09:06:00.000Z" },
  { studentName: "Ali Raza", rollNumber: "FA-2023-BSIT-092", degree: "BS Information Technology", department: "Information Technology", cgpa: "3.21", issueDate: "2026-12-21", university: "Lahore Garrison University", timestamp: "2026-12-20T09:07:00.000Z", revoked: "Degree withdrawn after disciplinary review (demo record)" },
];

interface DemoData {
  certificates: CertificateRecord[];
  audit: AuditEntry[];
  verifications: number;
  failedVerifications: number;
  keys: IssuerKeys;
}

const globalStore = globalThis as unknown as { __certchainDemo?: DemoData };

function issuerKeys(): IssuerKeys {
  const pem = process.env.CERTCHAIN_ISSUER_PRIVATE_KEY?.replace(/\\n/g, "\n");
  return createIssuerKeys(pem || undefined);
}

function seedCertificates(keys: IssuerKeys): CertificateRecord[] {
  const records: CertificateRecord[] = [];
  let previousHash = GENESIS_HASH;
  SEED_INPUTS.forEach((seed, index) => {
    const { timestamp, revoked, ...input } = seed;
    const record = mineCertificate({
      input,
      blockIndex: index + 1,
      previousHash,
      issuerKeys: keys,
      issuer: ISSUER,
      timestamp,
    });
    if (revoked) {
      record.status = "revoked";
      record.revokeReason = revoked;
      record.revokedAt = "2026-12-20T10:00:00.000Z";
    }
    records.push(record);
    previousHash = record.hash;
  });
  return records;
}

function demoData(): DemoData {
  if (!globalStore.__certchainDemo) {
    const keys = issuerKeys();
    globalStore.__certchainDemo = {
      certificates: seedCertificates(keys),
      audit: [
        {
          id: "seed-audit",
          at: "2026-12-20T09:07:00.000Z",
          actor: "System",
          action: "Chain initialised",
          target: "Genesis block",
          result: "info",
          details: "Demo chain seeded with 8 certificates, 1 revoked for demonstration.",
        },
      ],
      verifications: 0,
      failedVerifications: 0,
      keys,
    };
  }
  return globalStore.__certchainDemo;
}

interface SupabaseConfig {
  url: string;
  key: string;
}

function supabaseConfig(): SupabaseConfig | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return { url: url.replace(/\/+$/, ""), key };
}

export function storeMode(): "supabase" | "demo" {
  return supabaseConfig() ? "supabase" : "demo";
}

/**
 * Server-side Supabase access through the PostgREST API with the service
 * role key. Direct REST keeps each query to one plain HTTP request with a
 * hard timeout, which is faster and more predictable in serverless
 * functions than a full client with auth and realtime machinery.
 */
async function supabaseRest<T>(
  config: SupabaseConfig,
  path: string,
  init: { method?: string; body?: unknown } = {},
): Promise<T> {
  const response = await fetch(`${config.url}/rest/v1/${path}`, {
    method: init.method ?? "GET",
    headers: {
      apikey: config.key,
      Authorization: `Bearer ${config.key}`,
      "Content-Type": "application/json",
      Prefer: "return=minimal",
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) {
    const detail = (await response.text()).slice(0, 300);
    throw new Error(`Supabase request failed (${response.status}): ${detail}`);
  }
  if (response.status === 204) return undefined as T;
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

function toRow(record: CertificateRecord) {
  return {
    id: record.id,
    student_name: record.studentName,
    roll_number: record.rollNumber,
    degree: record.degree,
    department: record.department,
    cgpa: record.cgpa,
    issue_date: record.issueDate,
    university: record.university,
    status: record.status,
    revoke_reason: record.revokeReason,
    revoked_at: record.revokedAt,
    block_index: record.blockIndex,
    block_timestamp: record.timestamp,
    previous_hash: record.previousHash,
    hash: record.hash,
    nonce: record.nonce,
    difficulty: record.difficulty,
    merkle_root: record.merkleRoot,
    signature: record.signature,
    issuer_public_key: record.issuerPublicKey,
    issuer: record.issuer,
  };
}

function fromRow(row: Record<string, unknown>): CertificateRecord {
  return {
    id: String(row.id),
    studentName: String(row.student_name),
    rollNumber: String(row.roll_number),
    degree: String(row.degree),
    department: String(row.department),
    cgpa: String(row.cgpa),
    issueDate: String(row.issue_date).slice(0, 10),
    university: String(row.university),
    status: row.status === "revoked" ? "revoked" : "active",
    revokeReason: (row.revoke_reason as string | null) ?? null,
    revokedAt: (row.revoked_at as string | null) ?? null,
    blockIndex: Number(row.block_index),
    // Postgres returns timestamptz with an offset. Normalise back to the
    // exact ISO string that was hashed when the block was mined.
    timestamp: new Date(String(row.block_timestamp)).toISOString(),
    previousHash: String(row.previous_hash),
    hash: String(row.hash),
    nonce: Number(row.nonce),
    difficulty: Number(row.difficulty),
    merkleRoot: String(row.merkle_root),
    signature: String(row.signature),
    issuerPublicKey: String(row.issuer_public_key),
    issuer: String(row.issuer),
  };
}

async function loadCertificates(): Promise<CertificateRecord[]> {
  const config = supabaseConfig();
  if (!config) return demoData().certificates;
  const data = await supabaseRest<Array<Record<string, unknown>>>(
    config,
    "certificates?select=*&order=block_index.asc",
  );
  if (!data || data.length === 0) {
    const seeded = seedCertificates(issuerKeys());
    await supabaseRest(config, "certificates", {
      method: "POST",
      body: seeded.map(toRow),
    });
    return seeded;
  }
  return data.map((row) => fromRow(row));
}

async function loadAudit(): Promise<AuditEntry[]> {
  const config = supabaseConfig();
  if (!config) return demoData().audit;
  const data = await supabaseRest<Array<Record<string, unknown>>>(
    config,
    "audit_logs?select=*&order=at.desc&limit=100",
  );
  return (data ?? []).map((row) => ({
    id: String(row.id),
    at: String(row.at),
    actor: String(row.actor),
    action: String(row.action),
    target: String(row.target),
    result: row.result as AuditEntry["result"],
    details: String(row.details ?? ""),
  }));
}

export async function addAudit(entry: Omit<AuditEntry, "id" | "at">): Promise<void> {
  const full: AuditEntry = {
    ...entry,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    at: new Date().toISOString(),
  };
  const config = supabaseConfig();
  if (!config) {
    demoData().audit.unshift(full);
    return;
  }
  await supabaseRest(config, "audit_logs", {
    method: "POST",
    body: {
      actor: full.actor,
      action: full.action,
      target: full.target,
      result: full.result,
      details: full.details,
    },
  });
}

export async function getState(): Promise<ChainState> {
  const config = supabaseConfig();
  const [certificates, audit, verificationRows] = await Promise.all([
    loadCertificates(),
    loadAudit(),
    config
      ? supabaseRest<Array<{ verdict: string }>>(config, "verification_logs?select=verdict")
      : Promise.resolve(null),
  ]);
  let verifications = 0;
  let failedVerifications = 0;
  if (!config) {
    verifications = demoData().verifications;
    failedVerifications = demoData().failedVerifications;
  } else {
    verifications = verificationRows?.length ?? 0;
    failedVerifications = (verificationRows ?? []).filter(
      (row) => row.verdict !== "verified",
    ).length;
  }
  return {
    mode: storeMode(),
    certificates,
    audit,
    chainValid: isChainValid(certificates),
    genesisHash: GENESIS_HASH,
    stats: {
      totalCertificates: certificates.length,
      active: certificates.filter((c) => c.status === "active").length,
      revoked: certificates.filter((c) => c.status === "revoked").length,
      blocks: certificates.length + 1,
      verifications,
      failedVerifications,
    },
  };
}

export async function issueCertificate(
  input: CertificateInput,
  actor: string,
): Promise<CertificateRecord> {
  const certificates = await loadCertificates();
  const last = certificates[certificates.length - 1];
  const keys = supabaseConfig() ? issuerKeys() : demoData().keys;
  const record = mineCertificate({
    input,
    blockIndex: certificates.length + 1,
    previousHash: last ? last.hash : GENESIS_HASH,
    issuerKeys: keys,
    issuer: ISSUER,
  });
  const config = supabaseConfig();
  if (!config) {
    demoData().certificates.push(record);
  } else {
    await supabaseRest(config, "certificates", { method: "POST", body: toRow(record) });
  }
  await addAudit({
    actor,
    action: "Certificate issued",
    target: record.id,
    result: "success",
    details: `${record.studentName} (${record.rollNumber}), block #${record.blockIndex}, nonce ${record.nonce}.`,
  });
  return record;
}

export async function setCertificateStatus(
  id: string,
  status: "active" | "revoked",
  reason: string,
  actor: string,
): Promise<CertificateRecord> {
  const certificates = await loadCertificates();
  const record = certificates.find((c) => c.id === id);
  if (!record) throw new Error("Certificate not found.");
  record.status = status;
  record.revokeReason = status === "revoked" ? reason : null;
  record.revokedAt = status === "revoked" ? new Date().toISOString() : null;
  const config = supabaseConfig();
  if (config) {
    await supabaseRest(config, `certificates?id=eq.${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: {
        status: record.status,
        revoke_reason: record.revokeReason,
        revoked_at: record.revokedAt,
      },
    });
  }
  await addAudit({
    actor,
    action: status === "revoked" ? "Certificate revoked" : "Certificate reinstated",
    target: id,
    result: "success",
    details: status === "revoked" ? reason : "Status restored to active. Block data unchanged.",
  });
  return record;
}

export async function verifyCertificate(query: string): Promise<VerificationResult> {
  const certificates = await loadCertificates();
  const needle = query.trim().toUpperCase();
  const record =
    certificates.find((c) => c.id.toUpperCase() === needle) ??
    certificates.find((c) => c.rollNumber.toUpperCase() === needle) ??
    null;
  const checkedAt = new Date().toISOString();
  if (!record) {
    const result: VerificationResult = {
      verdict: "not-found",
      checks: {
        exists: false,
        hashMatches: false,
        chainLinkIntact: false,
        signatureValid: false,
        merkleMatches: false,
        statusActive: false,
      },
      certificate: null,
      message: "No certificate with this ID exists on the chain. Treat the document as fake.",
      checkedAt,
    };
    await logVerification(query, result);
    return result;
  }
  const checks = checkCertificate(record, certificates);
  const cryptoOk =
    checks.hashMatches && checks.chainLinkIntact && checks.signatureValid && checks.merkleMatches;
  const verdict = !cryptoOk ? "fake" : record.status === "revoked" ? "revoked" : "verified";
  const message =
    verdict === "verified"
      ? "Genuine certificate. Every security check passed."
      : verdict === "revoked"
        ? "This certificate is real but has been revoked by the university."
        : "Tampering detected. The data does not match the sealed block hash.";
  const result: VerificationResult = { verdict, checks, certificate: record, message, checkedAt };
  await logVerification(record.id, result);
  return result;
}

async function logVerification(id: string, result: VerificationResult): Promise<void> {
  const config = supabaseConfig();
  const audit = addAudit({
    actor: "Public verifier",
    action: "Verification check",
    target: id,
    result: result.verdict === "verified" ? "success" : "failed",
    details: result.message,
  });
  if (!config) {
    demoData().verifications += 1;
    if (result.verdict !== "verified") demoData().failedVerifications += 1;
    await audit;
    return;
  }
  await Promise.all([
    supabaseRest(config, "verification_logs", {
      method: "POST",
      body: {
        certificate_id: id,
        verdict: result.verdict,
        checks: result.checks,
      },
    }),
    audit,
  ]);
}

/**
 * Tamper simulation for Module 6: edit a copy of a certificate and run
 * the checks on the copy. The real record is never changed.
 */
export async function simulateTamper(
  id: string,
  field: "studentName" | "cgpa" | "degree" | "rollNumber",
  value: string,
): Promise<VerificationResult> {
  const certificates = await loadCertificates();
  const record = certificates.find((c) => c.id === id);
  if (!record) throw new Error("Certificate not found.");
  const tampered: CertificateRecord = { ...record, [field]: value };
  const chain = certificates.map((c) => (c.id === id ? tampered : c));
  const checks = checkCertificate(tampered, chain);
  await addAudit({
    actor: "Security demo",
    action: "Tamper simulation",
    target: id,
    result: "info",
    details: `Edited ${field} to "${value}" on a copy. Hash check failed as expected. Real record untouched.`,
  });
  return {
    verdict: "fake",
    checks,
    certificate: tampered,
    message: "Tampering detected. The edited data no longer matches the sealed block hash or Merkle root.",
    checkedAt: new Date().toISOString(),
  };
}
