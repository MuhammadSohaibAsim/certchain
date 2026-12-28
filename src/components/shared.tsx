"use client";

import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import {
  BadgeCheck,
  Ban,
  CheckCircle2,
  Check,
  ChevronDown,
  Copy,
  Fingerprint,
  Link2,
  ScanSearch,
  ShieldAlert,
  Signature,
  XCircle,
} from "lucide-react";
import type { CertificateRecord, VerificationResult } from "@/lib/types";

export const TEAM = [
  { module: "Frontend and Verification Portal", owner: "Muhammad Abdullah", roll: "FA-2023-BSCS-261", detail: "Apple style UI, verify flow, result states, responsive design." },
  { module: "Blockchain Core Engine", owner: "Husnain Ayyub", roll: "FA-2023-BSCS-282", detail: "Blocks, SHA-256, proof of work, Merkle root, chain validation." },
  { module: "Database and Backend APIs", owner: "Muhammad Sohaib Asim", roll: "FA-2023-BSCS-278", detail: "Supabase schema, API routes, data layer, demo fallback mode." },
  { module: "Admin, Auth and Issuance", owner: "Hafiz Muhammad Hamza Khalid", roll: "FA-2023-BSCS-283", detail: "Registrar login, issue form, bulk CSV import, revocation." },
  { module: "QR and Digital Certificate", owner: "Muneeb Maroof", roll: "FA-2023-BSCS-247", detail: "QR generation, camera scanning, printable certificate." },
  { module: "Security, Audit and Analytics", owner: "Abdul Moeez", roll: "FA-2023-BSCS-276", detail: "Digital signatures, tamper demo, audit log, analytics, tests." },
];

export function shortHash(hash: string): string {
  return `${hash.slice(0, 10)}...${hash.slice(-8)}`;
}

export function Dropdown({
  value,
  options,
  onChange,
  className = "",
  label,
}: {
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
  className?: string;
  label: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const selected = options.find((option) => option.value === value);

  useEffect(() => {
    if (!open) return;
    function close(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <div ref={ref} className={`relative ${className}`}>
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className={`flex h-12 w-full items-center justify-between gap-3 rounded-[14px] border bg-white px-4 text-left text-[15px] font-medium transition ${
          open ? "border-[#0071e3] shadow-[0_0_0_4px_rgba(0,113,227,0.15)]" : "border-[#d2d2d7] hover:border-[#aeaeb2]"
        }`}
      >
        <span className="truncate">{selected?.label ?? value}</span>
        <ChevronDown size={17} className={`shrink-0 text-[#6e6e73] transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="pop-in absolute inset-x-0 top-[calc(100%+8px)] z-40 max-h-72 overflow-y-auto rounded-3xl bg-white p-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.16)] ring-1 ring-[#e5e5ea]">
          {options.map((option) => {
            const active = option.value === value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-left text-[15px] transition ${
                  active ? "bg-[#e3f0fc] font-semibold text-[#0071e3]" : "text-[#1d1d1f] hover:bg-[#f5f5f7]"
                }`}
              >
                <span className="truncate">{option.label}</span>
                {active && <Check size={16} className="shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function CopyButton({ value, label = "Copy" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="inline-flex items-center gap-1.5 rounded-full bg-[#f5f5f7] px-3 py-1.5 text-xs font-semibold text-[#424245] ring-1 ring-[#e5e5ea] transition hover:bg-[#e8e8ed]"
      onClick={async () => {
        await navigator.clipboard.writeText(value).catch(() => undefined);
        setCopied(true);
        setTimeout(() => setCopied(false), 1600);
      }}
    >
      <Copy size={13} />
      {copied ? "Copied" : label}
    </button>
  );
}

export function QrImage({ certificateId, size = 148 }: { certificateId: string; size?: number }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    const url = `${window.location.origin}/verify/${certificateId}`;
    QRCode.toDataURL(url, { width: size * 2, margin: 1, color: { dark: "#1d1d1f", light: "#ffffff" } })
      .then(setSrc)
      .catch(() => setSrc(""));
  }, [certificateId, size]);
  if (!src) {
    return (
      <div
        className="flex items-center justify-center rounded-2xl bg-[#f5f5f7] text-xs text-[#6e6e73] ring-1 ring-[#e5e5ea]"
        style={{ width: size, height: size }}
      >
        QR loading
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={`QR code to verify certificate ${certificateId}`}
      width={size}
      height={size}
      className="rounded-2xl ring-1 ring-[#e5e5ea]"
    />
  );
}

export function StatusBadge({ status }: { status: CertificateRecord["status"] }) {
  if (status === "revoked") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fdecec] px-3 py-1.5 text-sm font-semibold text-[#d70015]">
        <Ban size={15} />
        Revoked
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e8f6ec] px-3 py-1.5 text-sm font-semibold text-[#248a3d]">
      <BadgeCheck size={15} />
      Active
    </span>
  );
}

const CHECK_ROWS = [
  { key: "exists", label: "Record exists on chain", icon: ScanSearch },
  { key: "hashMatches", label: "SHA-256 hash matches sealed block", icon: Fingerprint },
  { key: "merkleMatches", label: "Merkle root matches certificate fields", icon: Link2 },
  { key: "chainLinkIntact", label: "Previous hash link intact", icon: Link2 },
  { key: "signatureValid", label: "Issuer digital signature valid", icon: Signature },
  { key: "statusActive", label: "Certificate status is active", icon: BadgeCheck },
] as const;

export function ChecksList({ result }: { result: VerificationResult }) {
  return (
    <div className="space-y-2">
      {CHECK_ROWS.map((row) => {
        const passed = result.checks[row.key];
        return (
          <div
            key={row.key}
            className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-[15px] font-medium ${
              passed ? "bg-[#e8f6ec] text-[#14532d]" : "bg-[#fdecec] text-[#7f1d1d]"
            }`}
          >
            <row.icon size={18} className={passed ? "text-[#248a3d]" : "text-[#d70015]"} />
            <span className="flex-1">{row.label}</span>
            {passed ? (
              <CheckCircle2 size={18} className="text-[#248a3d]" />
            ) : (
              <XCircle size={18} className="text-[#d70015]" />
            )}
          </div>
        );
      })}
    </div>
  );
}

export function VerdictBanner({ result }: { result: VerificationResult }) {
  const styles = {
    verified: "bg-[#e8f6ec] text-[#14532d]",
    revoked: "bg-[#fff4e5] text-[#7c2d12]",
    fake: "bg-[#fdecec] text-[#7f1d1d]",
    "not-found": "bg-[#fdecec] text-[#7f1d1d]",
  } as const;
  const titles = {
    verified: "Verified. Genuine certificate.",
    revoked: "Revoked certificate.",
    fake: "Fake. Tampering detected.",
    "not-found": "Not found. Treat as fake.",
  } as const;
  return (
    <div className={`flex items-start gap-3 rounded-3xl px-5 py-4 ${result.verdict === "verified" ? "verdict-verified" : "pop-in"} ${styles[result.verdict]}`}>
      {result.verdict === "verified" ? (
        <BadgeCheck size={26} className="mt-0.5 shrink-0 text-[#248a3d]" />
      ) : (
        <ShieldAlert size={26} className="mt-0.5 shrink-0" />
      )}
      <div>
        <p className="text-lg font-bold tracking-tight">{titles[result.verdict]}</p>
        <p className="text-sm opacity-80">{result.message}</p>
      </div>
    </div>
  );
}

export function CertificateSummary({ certificate }: { certificate: CertificateRecord }) {
  const rows: Array<[string, string]> = [
    ["Student", certificate.studentName],
    ["Roll Number", certificate.rollNumber],
    ["Degree", certificate.degree],
    ["Department", certificate.department],
    ["CGPA", certificate.cgpa],
    ["Issue Date", certificate.issueDate],
    ["University", certificate.university],
    ["Certificate ID", certificate.id],
    ["Block", `#${certificate.blockIndex} (nonce ${certificate.nonce}, difficulty ${certificate.difficulty})`],
    ["Issuer", certificate.issuer],
  ];
  return (
    <div className="space-y-3 text-[15px]">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4 border-b border-[#f2f2f7] pb-2.5">
          <span className="shrink-0 text-[#6e6e73]">{label}</span>
          <span className="text-right font-semibold">{value}</span>
        </div>
      ))}
      {certificate.status === "revoked" && certificate.revokeReason && (
        <div className="rounded-2xl bg-[#fdecec] px-4 py-3 text-sm text-[#7f1d1d]">
          <span className="font-bold">Revocation reason:</span> {certificate.revokeReason}
        </div>
      )}
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#6e6e73]">Block Hash</p>
        <p className="hash mt-1 text-[#424245]">{certificate.hash}</p>
      </div>
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#6e6e73]">Previous Hash</p>
        <p className="hash mt-1 text-[#424245]">{certificate.previousHash}</p>
      </div>
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#6e6e73]">Merkle Root</p>
        <p className="hash mt-1 text-[#424245]">{certificate.merkleRoot}</p>
      </div>
    </div>
  );
}
