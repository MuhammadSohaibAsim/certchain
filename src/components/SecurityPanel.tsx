"use client";

import { useMemo, useState } from "react";
import { BarChart3, ScrollText, ShieldAlert } from "lucide-react";
import type { ChainState, VerificationResult } from "@/lib/types";
import { ChecksList, Dropdown, VerdictBanner } from "./shared";

const TAMPER_FIELDS = [
  { key: "cgpa", label: "CGPA", sample: "4.00" },
  { key: "studentName", label: "Student Name", sample: "Fake Name" },
  { key: "degree", label: "Degree", sample: "PhD Computer Science" },
  { key: "rollNumber", label: "Roll Number", sample: "FA-2023-BSCS-999" },
] as const;

export function SecurityPanel({
  state,
  onChanged,
}: {
  state: ChainState;
  onChanged: () => Promise<void>;
}) {
  const [certificateId, setCertificateId] = useState(state.certificates[0]?.id ?? "");
  const [field, setField] = useState<(typeof TAMPER_FIELDS)[number]["key"]>("cgpa");
  const [value, setValue] = useState("4.00");
  const [result, setResult] = useState<VerificationResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const degreeCounts = useMemo(() => {
    const counts = new Map<string, number>();
    state.certificates.forEach((c) => counts.set(c.degree, (counts.get(c.degree) ?? 0) + 1));
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [state.certificates]);
  const maxDegree = Math.max(1, ...degreeCounts.map(([, count]) => count));

  async function runTamper() {
    setBusy(true);
    setError("");
    const response = await fetch("/api/tamper", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: certificateId, field, value }),
    });
    const data = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok) {
      setError(data.error ?? "Tamper simulation failed.");
      return;
    }
    setResult(data as VerificationResult);
    await onChanged();
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Security Centre</h2>
        <p className="mt-1 text-[#6e6e73]">
          Tamper simulation, audit trail and analytics. Module 6, Abdul Moeez.
        </p>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div className="card p-7 lg:sticky lg:top-24">
          <h3 className="flex items-center gap-2 text-xl font-bold tracking-tight">
            <ShieldAlert size={21} className="text-[#d70015]" />
            Tamper Simulation
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-[#6e6e73]">
            Edit a copy of a certificate the way a forger would, then run verification.
            The real record is never changed. Watch the hash and Merkle checks fail.
          </p>
          <div className="mt-5 space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-[#424245]">Certificate</span>
              <Dropdown
                label="Certificate to forge"
                value={certificateId}
                onChange={setCertificateId}
                options={state.certificates.map((c) => ({ value: c.id, label: `${c.studentName} (${c.id})` }))}
              />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-[#424245]">Field to Forge</span>
                <Dropdown
                  label="Field to forge"
                  value={field}
                  onChange={(nextValue) => {
                    const next = TAMPER_FIELDS.find((item) => item.key === nextValue);
                    if (next) {
                      setField(next.key);
                      setValue(next.sample);
                    }
                  }}
                  options={TAMPER_FIELDS.map((item) => ({ value: item.key, label: item.label }))}
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-[#424245]">Fake Value</span>
                <input className="input" value={value} onChange={(event) => setValue(event.target.value)} />
              </label>
            </div>
            <button
              className="flex h-11 w-full items-center justify-center rounded-full bg-[#d70015] px-6 font-semibold text-white transition hover:-translate-y-px hover:bg-[#b50012] hover:shadow-[0_8px_20px_rgba(215,0,21,0.3)] active:scale-[0.98] disabled:opacity-50"
              type="button"
              onClick={runTamper}
              disabled={busy || !certificateId || !value.trim()}
            >
              {busy ? "Running checks..." : "Forge It and Verify"}
            </button>
            {error && <p className="rounded-2xl bg-[#fdecec] px-4 py-3 text-sm font-medium text-[#7f1d1d]">{error}</p>}
          </div>
          {result && (
            <div className="mt-6 space-y-4">
              <VerdictBanner result={result} />
              <ChecksList result={result} />
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="card p-7">
            <h3 className="flex items-center gap-2 text-xl font-bold tracking-tight">
              <BarChart3 size={21} className="text-[#0071e3]" />
              Analytics
            </h3>
            <div className="mt-5 space-y-4">
              {degreeCounts.map(([degree, count]) => (
                <div key={degree}>
                  <div className="flex justify-between text-sm">
                    <span className="font-medium">{degree}</span>
                    <span className="font-bold">{count}</span>
                  </div>
                  <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-[#f2f2f7]">
                    <div
                      className="h-full rounded-full bg-[#0071e3]"
                      style={{ width: `${(count / maxDegree) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-6 grid grid-cols-3 gap-3 text-center">
              <div className="rounded-2xl bg-[#f5f5f7] px-3 py-4">
                <p className="text-2xl font-bold">{state.stats.verifications}</p>
                <p className="text-xs font-medium text-[#6e6e73]">Verifications</p>
              </div>
              <div className="rounded-2xl bg-[#e8f6ec] px-3 py-4">
                <p className="text-2xl font-bold text-[#248a3d]">
                  {state.stats.verifications - state.stats.failedVerifications}
                </p>
                <p className="text-xs font-medium text-[#6e6e73]">Passed</p>
              </div>
              <div className="rounded-2xl bg-[#fdecec] px-3 py-4">
                <p className="text-2xl font-bold text-[#d70015]">{state.stats.failedVerifications}</p>
                <p className="text-xs font-medium text-[#6e6e73]">Failed or Revoked</p>
              </div>
            </div>
          </div>

          <div className="card p-7">
            <h3 className="flex items-center gap-2 text-xl font-bold tracking-tight">
              <ScrollText size={21} className="text-[#0071e3]" />
              Audit Log
            </h3>
            <p className="mt-2 text-sm text-[#6e6e73]">
              Issue, revoke, login and verification events, newest first.
            </p>
            <div className="mt-4 max-h-96 space-y-2 overflow-y-auto pr-1">
              {state.audit.length === 0 && (
                <p className="rounded-2xl bg-[#f5f5f7] px-4 py-3 text-sm text-[#6e6e73]">No audit events yet.</p>
              )}
              {state.audit.map((entry) => (
                <div key={entry.id} className="rounded-2xl bg-[#f5f5f7] px-4 py-3 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        entry.result === "success"
                          ? "bg-[#e8f6ec] text-[#248a3d]"
                          : entry.result === "failed"
                            ? "bg-[#fdecec] text-[#d70015]"
                            : "bg-[#e8f0fe] text-[#0071e3]"
                      }`}
                    >
                      {entry.action}
                    </span>
                    <span className="font-semibold">{entry.target}</span>
                    <span className="text-[#6e6e73]">by {entry.actor}</span>
                  </div>
                  <p className="mt-1 text-[#424245]">{entry.details}</p>
                  <p className="mt-1 text-xs text-[#6e6e73]">
                    {new Date(entry.at).toLocaleString("en-GB", { timeZone: "Asia/Karachi" })} PKT
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
