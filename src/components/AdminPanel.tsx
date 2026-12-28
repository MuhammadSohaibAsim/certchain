"use client";

import { useState } from "react";
import { Download, FileSpreadsheet, Lock, PlusCircle } from "lucide-react";
import type { CertificateInput, CertificateRecord, ChainState } from "@/lib/types";

const EMPTY: CertificateInput = {
  studentName: "",
  rollNumber: "",
  degree: "BS Computer Science",
  department: "Computer Science",
  cgpa: "",
  issueDate: "2026-12-21",
  university: "Lahore Garrison University",
};

const SAMPLE_CSV = `studentName,rollNumber,degree,department,cgpa,issueDate,university
Fatima Noor,FA-2023-BSCS-301,BS Computer Science,Computer Science,3.84,2026-12-21,Lahore Garrison University
Bilal Ahmed,FA-2023-BSCS-302,BS Computer Science,Computer Science,3.37,2026-12-21,Lahore Garrison University`;

export function AdminPanel({
  state,
  loggedIn,
  onAuthChange,
  onChanged,
  onIssued,
}: {
  state: ChainState;
  loggedIn: boolean;
  onAuthChange: (loggedIn: boolean) => void;
  onChanged: () => Promise<void>;
  onIssued: (record: CertificateRecord) => void;
}) {
  const [passcode, setPasscode] = useState("");
  const [form, setForm] = useState<CertificateInput>(EMPTY);
  const [csv, setCsv] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function login(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const response = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ passcode }),
    });
    const data = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok) {
      setMessage(data.error ?? "Login failed.");
      return;
    }
    onAuthChange(true);
    setPasscode("");
    await onChanged();
  }

  async function issue(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const response = await fetch("/api/certificates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok) {
      setMessage(data.error ?? "Issuing failed.");
      if (response.status === 401) onAuthChange(false);
      return;
    }
    setForm(EMPTY);
    setMessage(`Issued ${data.id} as block #${data.blockIndex}.`);
    await onChanged();
    onIssued(data as CertificateRecord);
  }

  async function bulkImport() {
    setBusy(true);
    setMessage("");
    const response = await fetch("/api/bulk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ csv }),
    });
    const data = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok) {
      setMessage(data.error ?? "Bulk import failed.");
      if (response.status === 401) onAuthChange(false);
      return;
    }
    setMessage(
      `Bulk import issued ${data.issued.length} certificate(s): ${data.issued.join(", ") || "none"}.` +
        (data.errors.length ? ` Errors: ${data.errors.join(" ")}` : ""),
    );
    setCsv("");
    await onChanged();
  }

  function download(filename: string, content: string, type: string) {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }

  function exportCsv() {
    const header = "id,studentName,rollNumber,degree,department,cgpa,issueDate,status,blockIndex,hash";
    const rows = state.certificates.map((c) =>
      [c.id, c.studentName, c.rollNumber, c.degree, c.department, c.cgpa, c.issueDate, c.status, c.blockIndex, c.hash]
        .map((value) => `"${String(value).replaceAll('"', '""')}"`)
        .join(","),
    );
    download("certchain-registry.csv", [header, ...rows].join("\n"), "text/csv");
  }

  if (!loggedIn) {
    return (
      <div className="flex flex-1 items-center justify-center py-6">
        <div className="card w-full max-w-md p-8">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0071e3] text-white">
            <Lock size={22} />
          </span>
          <h2 className="mt-5 text-2xl font-bold tracking-tight">Registrar Login</h2>
          <p className="mt-2 text-[15px] leading-relaxed text-[#6e6e73]">
            Only the registrar office can issue or revoke certificates. Every login attempt,
            successful or failed, is written to the audit log.
          </p>
          <form onSubmit={login} className="mt-6 space-y-3">
            <input
              className="input"
              type="password"
              placeholder="Registrar passcode"
              value={passcode}
              onChange={(event) => setPasscode(event.target.value)}
              autoComplete="current-password"
            />
            <button className="btn-primary w-full" type="submit" disabled={busy || !passcode}>
              {busy ? "Checking..." : "Sign In"}
            </button>
          </form>
          {message && <p className="mt-4 rounded-2xl bg-[#fdecec] px-4 py-3 text-sm font-medium text-[#7f1d1d]">{message}</p>}
        </div>
      </div>
    );
  }

  const fields: Array<{ key: keyof CertificateInput; label: string; placeholder: string }> = [
    { key: "studentName", label: "Student Name", placeholder: "Full name" },
    { key: "rollNumber", label: "Roll Number", placeholder: "FA-2023-BSCS-261" },
    { key: "degree", label: "Degree", placeholder: "BS Computer Science" },
    { key: "department", label: "Department", placeholder: "Computer Science" },
    { key: "cgpa", label: "CGPA", placeholder: "3.50" },
    { key: "issueDate", label: "Issue Date", placeholder: "2026-12-21" },
    { key: "university", label: "University", placeholder: "Lahore Garrison University" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Registrar Panel</h2>
          <p className="mt-1 text-[#6e6e73]">Issue certificates as mined blocks. Each issue is signed and audit logged.</p>
        </div>
      </div>

      {message && (
        <p className="rounded-3xl bg-[#e8f6ec] px-5 py-4 text-[15px] font-medium text-[#14532d]">{message}</p>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={issue} className="card p-7">
          <h3 className="flex items-center gap-2 text-xl font-bold tracking-tight">
            <PlusCircle size={21} className="text-[#0071e3]" />
            Issue Certificate
          </h3>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {fields.map((field) => (
              <label key={field.key} className={field.key === "studentName" || field.key === "university" ? "sm:col-span-2" : ""}>
                <span className="mb-1.5 block text-sm font-semibold text-[#424245]">{field.label}</span>
                <input
                  className="input"
                  placeholder={field.placeholder}
                  value={form[field.key]}
                  onChange={(event) => setForm({ ...form, [field.key]: event.target.value })}
                  required
                />
              </label>
            ))}
          </div>
          <button className="btn-primary mt-6 w-full" type="submit" disabled={busy}>
            {busy ? "Mining block..." : "Mine and Issue Certificate"}
          </button>
          <p className="mt-3 text-center text-sm text-[#6e6e73]">
            Mining runs proof of work until the hash starts with 00, then the issuer signs it.
          </p>
        </form>

        <div className="space-y-6">
          <div className="card p-7">
            <h3 className="flex items-center gap-2 text-xl font-bold tracking-tight">
              <FileSpreadsheet size={21} className="text-[#0071e3]" />
              Bulk Import a Graduating Class
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#6e6e73]">
              Paste CSV with header studentName, rollNumber, degree, department, cgpa, issueDate, university.
              Up to 50 rows per import, each mined as its own block.
            </p>
            <textarea
              className="input mt-4 min-h-32 font-mono !text-[13px]"
              placeholder={SAMPLE_CSV}
              value={csv}
              onChange={(event) => setCsv(event.target.value)}
            />
            <div className="mt-4 flex flex-wrap gap-3">
              <button className="btn-primary" type="button" onClick={bulkImport} disabled={busy || !csv.trim()}>
                Import and Issue All
              </button>
              <button className="btn-secondary" type="button" onClick={() => setCsv(SAMPLE_CSV)}>
                Load Sample Rows
              </button>
            </div>
          </div>

          <div className="card p-7">
            <h3 className="flex items-center gap-2 text-xl font-bold tracking-tight">
              <Download size={21} className="text-[#0071e3]" />
              Export Registry
            </h3>
            <p className="mt-2 text-sm text-[#6e6e73]">
              Download the full certificate registry for records or the project report.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <button className="btn-secondary" type="button" onClick={exportCsv}>
                Download CSV
              </button>
              <button
                className="btn-secondary"
                type="button"
                onClick={() =>
                  download("certchain-registry.json", JSON.stringify(state.certificates, null, 2), "application/json")
                }
              >
                Download JSON
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
