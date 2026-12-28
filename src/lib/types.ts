export type CertificateStatus = "active" | "revoked";

export interface CertificateInput {
  studentName: string;
  rollNumber: string;
  degree: string;
  department: string;
  cgpa: string;
  issueDate: string;
  university: string;
}

export interface CertificateRecord extends CertificateInput {
  id: string;
  status: CertificateStatus;
  revokeReason: string | null;
  revokedAt: string | null;
  blockIndex: number;
  timestamp: string;
  previousHash: string;
  hash: string;
  nonce: number;
  difficulty: number;
  merkleRoot: string;
  signature: string;
  issuerPublicKey: string;
  issuer: string;
}

export interface AuditEntry {
  id: string;
  at: string;
  actor: string;
  action: string;
  target: string;
  result: "success" | "failed" | "info";
  details: string;
}

export interface VerificationChecks {
  exists: boolean;
  hashMatches: boolean;
  chainLinkIntact: boolean;
  signatureValid: boolean;
  merkleMatches: boolean;
  statusActive: boolean;
}

export type VerificationVerdict = "verified" | "revoked" | "fake" | "not-found";

export interface VerificationResult {
  verdict: VerificationVerdict;
  checks: VerificationChecks;
  certificate: CertificateRecord | null;
  message: string;
  checkedAt: string;
}

export interface ChainState {
  mode: "supabase" | "demo";
  certificates: CertificateRecord[];
  audit: AuditEntry[];
  chainValid: boolean;
  genesisHash: string;
  stats: {
    totalCertificates: number;
    active: number;
    revoked: number;
    blocks: number;
    verifications: number;
    failedVerifications: number;
  };
}

export interface ProofBundle {
  type: "certchain-proof-bundle";
  version: 1;
  exportedAt: string;
  verifyUrl: string;
  expectedPreviousHash: string;
  genesisHash: string;
  certificate: CertificateRecord;
}

export interface ProofResult {
  verdict: VerificationVerdict;
  checks: VerificationChecks;
  certificate: CertificateRecord | null;
  message: string;
  checkedAt: string;
  exportedAt: string | null;
}
