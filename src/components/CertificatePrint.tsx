"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BadgeCheck, GraduationCap, Printer } from "lucide-react";
import type { CertificateRecord, ChainState } from "@/lib/types";
import { QrImage, StatusBadge } from "./shared";

/**
 * Module 5: QR and Digital Certificate (Muneeb Maroof)
 * Printable certificate. Print or save as PDF from the browser.
 */
export function CertificatePrint({ certificateId }: { certificateId: string }) {
  const [certificate, setCertificate] = useState<CertificateRecord | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/state", { cache: "no-store" })
      .then((response) => response.json())
      .then((data: ChainState) => {
        const found = data.certificates.find((c) => c.id === certificateId);
        if (found) setCertificate(found);
        else setError("Certificate not found on the chain.");
      })
      .catch(() => setError("Could not load the certificate."));
  }, [certificateId]);

  if (error) {
    return (
      <main className="mx-auto max-w-2xl px-5 py-20 text-center">
        <p className="rounded-3xl bg-[#fdecec] px-5 py-4 font-medium text-[#7f1d1d]">{error}</p>
        <Link href="/" className="btn-primary mt-6">
          Back to CertChain
        </Link>
      </main>
    );
  }

  if (!certificate) {
    return <main className="px-5 py-20 text-center text-[#6e6e73]">Loading certificate...</main>;
  }

  return (
    <main className="mx-auto w-full max-w-4xl px-5 py-10">
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link href="/" className="btn-secondary">
          <ArrowLeft size={17} />
          Back
        </Link>
        <button className="btn-primary" type="button" onClick={() => window.print()}>
          <Printer size={17} />
          Print or Save as PDF
        </button>
      </div>

      <article className="print-card card p-8 sm:p-14">
        <div className="text-center">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#0071e3] text-white">
            <GraduationCap size={32} />
          </span>
          <p className="mt-5 text-sm font-semibold uppercase tracking-[0.22em] text-[#0071e3]">
            {certificate.university}
          </p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight">Certificate of Degree</h1>
          <p className="mt-4 text-[#6e6e73]">This is to certify that</p>
          <p className="mt-2 text-3xl font-bold tracking-tight">{certificate.studentName}</p>
          <p className="mt-2 text-[#424245]">Roll Number {certificate.rollNumber}</p>
          <p className="mx-auto mt-5 max-w-xl leading-relaxed text-[#424245]">
            has successfully completed the requirements for the degree of{" "}
            <span className="font-bold text-[#1d1d1f]">{certificate.degree}</span> in the{" "}
            {certificate.department}, with a CGPA of{" "}
            <span className="font-bold text-[#1d1d1f]">{certificate.cgpa}</span>, issued on{" "}
            {certificate.issueDate}.
          </p>
          <div className="mt-6 flex justify-center">
            <StatusBadge status={certificate.status} />
          </div>
          {certificate.status === "revoked" && certificate.revokeReason && (
            <p className="mx-auto mt-4 max-w-xl rounded-2xl bg-[#fdecec] px-4 py-3 text-sm font-medium text-[#7f1d1d]">
              Revoked: {certificate.revokeReason}
            </p>
          )}
        </div>

        <div className="mt-12 grid items-end gap-8 border-t border-[#e5e5ea] pt-8 sm:grid-cols-[1fr_auto]">
          <div className="space-y-3 text-sm">
            <p>
              <span className="font-semibold text-[#6e6e73]">Certificate ID </span>
              <span className="font-bold">{certificate.id}</span>
            </p>
            <p>
              <span className="font-semibold text-[#6e6e73]">Blockchain Block </span>
              <span className="font-bold">#{certificate.blockIndex}</span>
              <span className="text-[#6e6e73]">, proof of work nonce {certificate.nonce}</span>
            </p>
            <div>
              <p className="font-semibold text-[#6e6e73]">SHA-256 Block Hash</p>
              <p className="hash mt-1 text-[#424245]">{certificate.hash}</p>
            </div>
            <p className="flex items-center gap-2 font-medium text-[#424245]">
              <BadgeCheck size={17} className="text-[#248a3d]" />
              Signed by {certificate.issuer}. Verify any time on CertChain.
            </p>
          </div>
          <div className="flex flex-col items-center gap-2">
            <QrImage certificateId={certificate.id} size={140} />
            <p className="text-xs font-medium text-[#6e6e73]">Scan to verify this certificate</p>
          </div>
        </div>
      </article>
    </main>
  );
}
