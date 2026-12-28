"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  Blocks,
  Building2,
  Camera,
  ChevronRight,
  ClipboardList,
  Database,
  Download,
  FileCheck2,
  GraduationCap,
  Home,
  Link2,
  Lock,
  LogOut,
  Menu,
  Printer,
  QrCode,
  Search,
  ShieldCheck,
  Upload,
  UserRound,
  Users,
  X,
} from "lucide-react";
import type { CertificateRecord, ChainState, ProofBundle, ProofResult, VerificationResult } from "@/lib/types";
import { AdminPanel } from "./AdminPanel";
import { SecurityPanel } from "./SecurityPanel";
import {
  CertificateSummary,
  ChecksList,
  CopyButton,
  Dropdown,
  QrImage,
  StatusBadge,
  TEAM,
  VerdictBanner,
  shortHash,
} from "./shared";

type View = "home" | "verify" | "registry" | "chain" | "admin" | "security" | "team" | "student" | "issuer" | "proof";

const NAV = [
  { key: "home", label: "Home", desc: "Verify a degree in seconds", icon: Home, group: "Main" },
  { key: "verify", label: "Verify", desc: "Six security checks on any certificate", icon: BadgeCheck, group: "Main" },
  { key: "registry", label: "Registry", desc: "Every issued certificate on chain", icon: ClipboardList, group: "Main" },
  { key: "chain", label: "Chain Explorer", desc: "Blocks, hashes and proof of work", icon: Blocks, group: "Main" },
  { key: "security", label: "Security Centre", desc: "Tamper test, audit log and analytics", icon: ShieldCheck, group: "Main" },
  { key: "student", label: "Students", desc: "Certificate portfolio by roll number", icon: GraduationCap, group: "Explore" },
  { key: "issuer", label: "Issuer", desc: "Lahore Garrison University profile", icon: Building2, group: "Explore" },
  { key: "proof", label: "Proof", desc: "Re-verify a proof bundle offline", icon: FileCheck2, group: "Explore" },
  { key: "team", label: "Team", desc: "Six members, six modules", icon: Users, group: "Explore" },
] as const;

export function CertChainApp({
  initialView = "home",
  initialQuery = "",
}: {
  initialView?: View;
  initialQuery?: string;
}) {
  const [view, setView] = useState<View>(initialView);
  const [state, setState] = useState<ChainState | null>(null);
  const [loadError, setLoadError] = useState("");
  const [query, setQuery] = useState(initialQuery);
  const [result, setResult] = useState<VerificationResult | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [selected, setSelected] = useState<CertificateRecord | null>(null);
  const [search, setSearch] = useState("");
  const [degreeFilter, setDegreeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [expandedBlock, setExpandedBlock] = useState<number | null>(null);
  const [scanMessage, setScanMessage] = useState("");
  const [studentRoll, setStudentRoll] = useState(initialView === "student" ? initialQuery : "");
  const [proofText, setProofText] = useState("");
  const [proofResult, setProofResult] = useState<ProofResult | null>(null);
  const [proofError, setProofError] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [adminLoggedIn, setAdminLoggedIn] = useState(false);
  const [statusTarget, setStatusTarget] = useState<CertificateRecord | null>(null);
  const [statusReason, setStatusReason] = useState("");
  const [statusBusy, setStatusBusy] = useState(false);
  const [statusError, setStatusError] = useState("");
  const [toast, setToast] = useState("");
  const [scanning, setScanning] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const refresh = useCallback(async () => {
    const response = await fetch("/api/state", { cache: "no-store" });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      setLoadError(data.error ?? "Could not load the chain.");
      return;
    }
    setLoadError("");
    setState(data as ChainState);
  }, []);

  useEffect(() => {
    refresh().catch(() => setLoadError("Could not load the chain. Check your connection and refresh."));
    fetch("/api/admin/session", { cache: "no-store" })
      .then((response) => response.json())
      .then((data) => setAdminLoggedIn(Boolean(data.loggedIn)))
      .catch(() => undefined);
  }, [refresh]);

  async function logoutAdmin() {
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => undefined);
    setAdminLoggedIn(false);
    setMenuOpen(false);
    if (view === "admin") setView("home");
  }

  const runVerify = useCallback(
    async (value: string) => {
      const trimmed = value.trim();
      if (!trimmed) return;
      setVerifying(true);
      const response = await fetch("/api/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: trimmed }),
      });
      const data = await response.json().catch(() => ({}));
      setVerifying(false);
      if (!response.ok) {
        setLoadError(data.error ?? "Verification failed.");
        return;
      }
      setResult(data as VerificationResult);
      setView("verify");
      refresh().catch(() => undefined);
    },
    [refresh],
  );

  useEffect(() => {
    if (initialQuery && initialView === "verify") runVerify(initialQuery).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stopScan = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setScanning(false);
  }, []);

  async function startScan() {
    setScanMessage("");
    const Detector = (window as unknown as { BarcodeDetector?: new (options: object) => { detect: (source: CanvasImageSource) => Promise<Array<{ rawValue: string }>> } }).BarcodeDetector;
    if (!Detector || !navigator.mediaDevices?.getUserMedia) {
      setScanMessage("Camera QR scanning is not supported in this browser. Enter the certificate ID instead, or open the QR link with your phone camera app.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      setScanning(true);
      await new Promise((resolve) => setTimeout(resolve, 100));
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      const detector = new Detector({ formats: ["qr_code"] });
      const tick = async () => {
        if (!streamRef.current || !videoRef.current) return;
        try {
          const codes = await detector.detect(videoRef.current);
          if (codes.length > 0) {
            const raw = codes[0].rawValue;
            const id = raw.includes("/verify/") ? raw.split("/verify/")[1].split(/[/?#]/)[0] : raw;
            stopScan();
            setQuery(id);
            runVerify(id).catch(() => undefined);
            return;
          }
        } catch {
          // Keep scanning until a code is readable.
        }
        setTimeout(tick, 350);
      };
      tick();
    } catch {
      setScanMessage("Camera permission was denied. Enter the certificate ID instead.");
      stopScan();
    }
  }

  const filtered = useMemo(() => {
    if (!state) return [];
    const needle = search.trim().toLowerCase();
    return state.certificates.filter((c) => {
      if (degreeFilter !== "all" && c.degree !== degreeFilter) return false;
      if (statusFilter !== "all" && c.status !== statusFilter) return false;
      if (!needle) return true;
      return [c.studentName, c.rollNumber, c.id, c.degree].join(" ").toLowerCase().includes(needle);
    });
  }, [state, search, degreeFilter, statusFilter]);

  const degrees = useMemo(
    () => [...new Set((state?.certificates ?? []).map((c) => c.degree))],
    [state],
  );

  function downloadProofBundle(certificate: CertificateRecord) {
    if (!state) return;
    const sorted = [...state.certificates].sort((a, b) => a.blockIndex - b.blockIndex);
    const position = sorted.findIndex((item) => item.id === certificate.id);
    const bundle: ProofBundle = {
      type: "certchain-proof-bundle",
      version: 1,
      exportedAt: new Date().toISOString(),
      verifyUrl: `${window.location.origin}/verify/${certificate.id}`,
      expectedPreviousHash: position <= 0 ? state.genesisHash : sorted[position - 1].hash,
      genesisHash: state.genesisHash,
      certificate,
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${certificate.id}-proof-bundle.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function checkProofBundle() {
    setProofError("");
    setProofResult(null);
    let parsed: unknown;
    try {
      parsed = JSON.parse(proofText);
    } catch {
      setProofError("That text is not valid JSON. Paste the full proof bundle file contents.");
      return;
    }
    const response = await fetch("/api/proof", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(parsed),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      setProofError(data.error ?? "Proof check failed.");
      return;
    }
    setProofResult(data as ProofResult);
  }

  async function confirmStatusChange() {
    if (!statusTarget) return;
    const revoking = statusTarget.status === "active";
    if (revoking && !statusReason.trim()) {
      setStatusError("Write a reason. Verifiers will see it.");
      return;
    }
    setStatusBusy(true);
    setStatusError("");
    const response = await fetch("/api/certificates/status", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: statusTarget.id,
        status: revoking ? "revoked" : "active",
        reason: revoking ? statusReason.trim() : "",
      }),
    });
    const data = await response.json().catch(() => ({}));
    setStatusBusy(false);
    if (!response.ok) {
      setStatusError(data.error ?? "Status update failed. Sign in as registrar first.");
      if (response.status === 401) {
        setAdminLoggedIn(false);
        setStatusTarget(null);
        setView("admin");
      }
      return;
    }
    setSelected(data as CertificateRecord);
    setStatusTarget(null);
    setStatusReason("");
    setToast(revoking ? `${statusTarget.id} revoked.` : `${statusTarget.id} reinstated.`);
    window.setTimeout(() => setToast(""), 4000);
    await refresh();
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-7xl flex-col px-5 pb-10 sm:px-8">
      <header className="no-print sticky top-0 z-40 -mx-5 bg-[#f2f2f7]/90 px-5 py-4 backdrop-blur sm:-mx-8 sm:px-8">
        <div className="relative flex items-center justify-between gap-4">
          <button type="button" className="flex shrink-0 items-center gap-3 text-left" onClick={() => { setView("home"); setMenuOpen(false); }}>
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#0071e3] text-white">
              <Blocks size={20} />
            </span>
            <span className="leading-tight">
              <span className="block text-lg font-bold tracking-tight">CertChain</span>
              <span className="hidden text-xs text-[#6e6e73] sm:block">Lahore Garrison University</span>
            </span>
          </button>
          <nav className="hidden items-center gap-5 xl:gap-7 lg:flex" aria-label="Main">
            {NAV.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setView(item.key)}
                className={`nav-link whitespace-nowrap text-[15px] font-medium ${
                  view === item.key ? "nav-link-active text-[#0071e3]" : "text-[#424245] hover:text-[#0071e3]"
                }`}
              >
                {item.key === "chain" ? "Chain" : item.key === "security" ? "Security" : item.label}
              </button>
            ))}
          </nav>
          <div className="flex shrink-0 items-center gap-2">
            {adminLoggedIn ? (
              <>
                <button
                  type="button"
                  className="btn-primary btn-sm !bg-[#248a3d]"
                  onClick={() => { setView("admin"); setMenuOpen(false); }}
                >
                  <Lock size={15} />
                  <span className="hidden sm:inline">Registrar Panel</span>
                  <span className="sm:hidden">Panel</span>
                </button>
                <button
                  type="button"
                  className="btn-secondary btn-sm !text-[#d70015]"
                  onClick={logoutAdmin}
                >
                  <LogOut size={16} />
                  Sign Out
                </button>
              </>
            ) : (
              <button
                type="button"
                className="btn-primary btn-sm"
                onClick={() => { setView("admin"); setMenuOpen(false); }}
              >
                <Lock size={15} />
                <span className="hidden sm:inline">Registrar Login</span>
                <span className="sm:hidden">Registrar</span>
              </button>
            )}
            <button
              type="button"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#1d1d1f] ring-1 ring-[#e5e5ea] lg:hidden"
              onClick={() => setMenuOpen((open) => !open)}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </header>

          {menuOpen && (
            <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
              <button type="button" className="absolute inset-0 h-full w-full bg-black/45" onClick={() => setMenuOpen(false)} aria-label="Close menu" />
              <nav className="sheet-up absolute inset-x-0 bottom-0 max-h-[94dvh] overflow-y-auto rounded-t-[28px] bg-white px-5 pb-8 pt-3 shadow-2xl" aria-label="Mobile">
                <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-[#d1d1d6]" />
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xl font-bold tracking-tight">CertChain</p>
                    <p className="mt-0.5 text-sm text-[#6e6e73]">Navigate across verification, registry and tools</p>
                  </div>
                  <button type="button" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f5f5f7] text-[#424245]" onClick={() => setMenuOpen(false)} aria-label="Close menu">
                    <X size={18} />
                  </button>
                </div>
                {["Main", "Explore"].map((group) => (
                  <div key={group} className="mt-6">
                    <p className="px-1 text-[13px] font-semibold text-[#6e6e73]">{group}</p>
                    <div className="mt-2 overflow-hidden rounded-3xl bg-[#f5f5f7] ring-1 ring-[#e5e5ea]">
                      {NAV.filter((item) => item.group === group).map((item) => {
                        const Icon = item.icon;
                        const active = view === item.key;
                        return (
                          <button
                            key={item.key}
                            type="button"
                            onClick={() => { setView(item.key); setMenuOpen(false); }}
                            className="flex w-full items-center gap-3.5 border-b border-[#e5e5ea] px-4 py-3.5 text-left last:border-b-0 active:bg-[#e8e8ed]"
                          >
                            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${active ? "bg-[#0071e3] text-white" : "bg-[#e3f0fc] text-[#0071e3]"}`}>
                              <Icon size={19} />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className={`block text-[15px] font-semibold ${active ? "text-[#0071e3]" : "text-[#1d1d1f]"}`}>{item.label}</span>
                              <span className="block truncate text-[13px] text-[#6e6e73]">{item.desc}</span>
                            </span>
                            <ChevronRight size={17} className="shrink-0 text-[#aeaeb2]" />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
                <div className="mt-6">
                  <p className="px-1 text-[13px] font-semibold text-[#6e6e73]">Registrar</p>
                  <div className="mt-2 overflow-hidden rounded-3xl bg-[#f5f5f7] ring-1 ring-[#e5e5ea]">
                    <button
                      type="button"
                      onClick={() => { setView("admin"); setMenuOpen(false); }}
                      className="flex w-full items-center gap-3.5 px-4 py-3.5 text-left active:bg-[#e8e8ed]"
                    >
                      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${adminLoggedIn ? "bg-[#248a3d] text-white" : "bg-[#e3f0fc] text-[#0071e3]"}`}>
                        <Lock size={19} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[15px] font-semibold text-[#1d1d1f]">{adminLoggedIn ? "Registrar Panel" : "Registrar Login"}</span>
                        <span className="block truncate text-[13px] text-[#6e6e73]">{adminLoggedIn ? "Issue, bulk import and revoke" : "Issue and revoke certificates"}</span>
                      </span>
                      <ChevronRight size={17} className="shrink-0 text-[#aeaeb2]" />
                    </button>
                  </div>
                </div>
              </nav>
            </div>
          )}

      {loadError && (
        <p className="mb-6 rounded-3xl bg-[#fdecec] px-5 py-4 font-medium text-[#7f1d1d]">{loadError}</p>
      )}

      <div key={view} className="view-enter flex w-full flex-1 flex-col pb-20 pt-4">
      {!state && !loadError && (
        <div className="card p-10 text-center text-[#6e6e73]">Loading the chain...</div>
      )}

      {state && view === "home" && (
        <>
          <section className="grid items-center gap-10 pt-6 lg:grid-cols-[1.05fr_0.95fr] lg:pt-12">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#0071e3]">
                Information Security Lab Project
              </p>
              <h1 className="mt-4 text-5xl font-bold leading-[1.05] tracking-tight sm:text-6xl">
                Degrees you can trust.
                <span className="block text-[#6e6e73]">Verified in seconds.</span>
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-[#424245]">
                CertChain issues every certificate as a mined blockchain block with a QR code.
                Scan it, enter the certificate ID, and six security checks prove whether the
                degree is genuine, revoked, or tampered.
              </p>
              <form
                className="card mt-8 p-3"
                onSubmit={(event) => {
                  event.preventDefault();
                  runVerify(query).catch(() => undefined);
                }}
              >
                <div className="flex flex-col gap-3 sm:flex-row">
                  <input
                    className="input flex-1 !border-0 !bg-[#f5f5f7] !py-3.5"
                    placeholder="Certificate ID or roll number"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    aria-label="Certificate ID or roll number"
                  />
                  <button className="btn-primary shrink-0" type="submit" disabled={verifying || !query.trim()}>
                    <ShieldCheck size={18} />
                    {verifying ? "Verifying..." : "Verify Certificate"}
                  </button>
                </div>
              </form>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button className="btn-secondary" type="button" onClick={scanning ? stopScan : startScan}>
                  <Camera size={17} className="text-[#0071e3]" />
                  {scanning ? "Stop Camera" : "Scan QR with Camera"}
                </button>
                <button
                  className="text-sm font-semibold text-[#0071e3]"
                  type="button"
                  onClick={() => {
                    const first = state.certificates[0];
                    if (first) {
                      setQuery(first.id);
                      runVerify(first.id).catch(() => undefined);
                    }
                  }}
                >
                  Try a demo certificate
                </button>
              </div>
              {scanning && (
                <video ref={videoRef} className="mt-4 w-full max-w-md rounded-3xl ring-1 ring-[#e5e5ea]" muted playsInline />
              )}
              {scanMessage && <p className="mt-3 max-w-xl text-sm text-[#b25000]">{scanMessage}</p>}
            </div>

            <div className="card p-7 sm:p-9">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="flex items-center gap-2 text-sm font-semibold text-[#0071e3]">
                    <GraduationCap size={18} />
                    Lahore Garrison University
                  </p>
                  <h2 className="mt-5 text-2xl font-bold tracking-tight">
                    {state.certificates[0]?.degree ?? "BS Computer Science"}
                  </h2>
                  <p className="mt-1 text-[#6e6e73]">{state.certificates[0]?.department}</p>
                </div>
                {state.certificates[0] && <StatusBadge status={state.certificates[0].status} />}
              </div>
              {state.certificates[0] && (
                <>
                  <div className="mt-8 space-y-4 text-[15px]">
                    {[
                      ["Student", state.certificates[0].studentName],
                      ["Roll Number", state.certificates[0].rollNumber],
                      ["Certificate ID", state.certificates[0].id],
                      ["Block", `#${state.certificates[0].blockIndex}, mined with proof of work`],
                    ].map(([label, value]) => (
                      <div key={label} className="flex justify-between gap-4 border-b border-[#f2f2f7] pb-3">
                        <span className="text-[#6e6e73]">{label}</span>
                        <span className="text-right font-semibold">{value}</span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-8 flex items-end justify-between gap-5">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#6e6e73]">
                        Block Hash, SHA-256
                      </p>
                      <p className="hash mt-2 text-[#424245]">{state.certificates[0].hash}</p>
                    </div>
                    <QrImage certificateId={state.certificates[0].id} size={112} />
                  </div>
                </>
              )}
            </div>
          </section>

          <section className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              [String(state.stats.totalCertificates), "Certificates issued"],
              [String(state.stats.active), "Active"],
              [String(state.stats.revoked), "Revoked"],
              [String(state.stats.verifications), "Verification checks run"],
            ].map(([value, label]) => (
              <div key={label} className="card p-6 text-center">
                <p className="text-4xl font-bold tracking-tight">{value}</p>
                <p className="mt-1 text-sm font-medium text-[#6e6e73]">{label}</p>
              </div>
            ))}
          </section>

          <section className="mt-14">
            <h2 className="text-2xl font-bold tracking-tight">How it works</h2>
            <div className="mt-6 grid gap-4 md:grid-cols-3">
              {[
                ["1. Registrar issues", "The registrar enters graduate details. CertChain mines a block with proof of work, links it to the previous hash, and signs it with the issuer key."],
                ["2. Certificate carries a QR", "The printed certificate shows a QR code and certificate ID. The QR opens the public verify page for that exact block."],
                ["3. Anyone verifies", "Six checks run live: record, hash, Merkle root, chain link, signature and status. Edit one field and verification fails."],
              ].map(([title, body]) => (
                <div key={title} className="card p-6">
                  <h3 className="font-bold tracking-tight">{title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-[#424245]">{body}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="mt-14">
            <h2 className="text-2xl font-bold tracking-tight">Built for everyone who touches a degree</h2>
            <p className="mt-2 max-w-2xl text-[#6e6e73]">
              No crypto wallet, no account, no waiting list. Every feature below works on this
              site right now.
            </p>
            <div className="mt-6 grid gap-4 md:grid-cols-3">
              <div className="card p-6">
                <UserRound size={26} className="text-[#0071e3]" />
                <h3 className="mt-3 font-bold tracking-tight">For Students</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-[#424245]">
                  One portfolio page per roll number with every certificate, QR code and a
                  shareable link for employers.
                </p>
                <button className="mt-4 text-sm font-semibold text-[#0071e3]" type="button" onClick={() => setView("student")}>
                  Open student portfolio
                </button>
              </div>
              <div className="card p-6">
                <Building2 size={26} className="text-[#0071e3]" />
                <h3 className="mt-3 font-bold tracking-tight">For Institutions</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-[#424245]">
                  A public issuer profile with chain status, issuance counts and the issuer
                  key fingerprint anyone can check.
                </p>
                <button className="mt-4 text-sm font-semibold text-[#0071e3]" type="button" onClick={() => setView("issuer")}>
                  View issuer profile
                </button>
              </div>
              <div className="card p-6">
                <FileCheck2 size={26} className="text-[#0071e3]" />
                <h3 className="mt-3 font-bold tracking-tight">For Employers</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-[#424245]">
                  Verify live in seconds, print a verification report, or check an exported
                  proof bundle without trusting our database.
                </p>
                <button className="mt-4 text-sm font-semibold text-[#0071e3]" type="button" onClick={() => setView("proof")}>
                  Check a proof bundle
                </button>
              </div>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[
                ["Six live checks", "Record, SHA-256 hash, Merkle root, chain link, Ed25519 signature and status."],
                ["Tamper simulation", "Edit a copy of any certificate and watch verification fail, live."],
                ["Bulk issuance", "Registrar imports up to 50 graduates by CSV, each mined as its own block."],
                ["Revocation that shows", "Revoked degrees stay on chain with a public reason, never silently deleted."],
                ["Audit trail", "Issue, revoke, login and verification events are logged and countable."],
                ["Proof you can carry", "Export a JSON proof bundle and re-verify it anywhere, any time."],
              ].map(([title, body]) => (
                <div key={title} className="card p-5">
                  <h3 className="font-bold tracking-tight">{title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#424245]">{body}</p>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {state && view === "verify" && (
        <section className="mx-auto my-auto w-full max-w-3xl py-6">
          <h2 className="text-3xl font-bold tracking-tight">Verify a Certificate</h2>
          <p className="mt-2 text-[#6e6e73]">
            Enter a certificate ID or roll number, or scan the QR code on the certificate.
          </p>
          <form
            className="card mt-6 p-3"
            onSubmit={(event) => {
              event.preventDefault();
              runVerify(query).catch(() => undefined);
            }}
          >
            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                className="input flex-1 !border-0 !bg-[#f5f5f7] !py-3.5"
                placeholder="CC-2026-XXXXXXXX or FA-2023-BSCS-261"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                aria-label="Certificate ID or roll number"
              />
              <button className="btn-primary shrink-0" type="submit" disabled={verifying || !query.trim()}>
                <ShieldCheck size={18} />
                {verifying ? "Verifying..." : "Verify"}
              </button>
              <button className="btn-secondary shrink-0" type="button" onClick={scanning ? stopScan : startScan}>
                <Camera size={17} className="text-[#0071e3]" />
                {scanning ? "Stop" : "Scan QR"}
              </button>
            </div>
          </form>
          {scanning && (
            <video ref={videoRef} className="mt-4 w-full rounded-3xl ring-1 ring-[#e5e5ea]" muted playsInline />
          )}
          {scanMessage && <p className="mt-3 text-sm text-[#b25000]">{scanMessage}</p>}

          <div className="mt-4 flex flex-wrap gap-2">
            <span className="py-1.5 text-sm font-medium text-[#6e6e73]">Demo IDs:</span>
            {state.certificates.slice(0, 3).map((c) => (
              <button
                key={c.id}
                type="button"
                className="rounded-full bg-white px-3 py-1.5 text-sm font-semibold ring-1 ring-[#e5e5ea] transition hover:ring-[#0071e3]"
                onClick={() => {
                  setQuery(c.id);
                  runVerify(c.id).catch(() => undefined);
                }}
              >
                {c.studentName.split(" ")[0]} {c.id}
              </button>
            ))}
            <button
              type="button"
              className="rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-[#d70015] ring-1 ring-[#e5e5ea]"
              onClick={() => {
                setQuery("CC-2026-FAKEFAKE");
                runVerify("CC-2026-FAKEFAKE").catch(() => undefined);
              }}
            >
              Fake ID demo
            </button>
          </div>

          {result && (
            <div className="mt-8 space-y-5">
              <VerdictBanner result={result} />
              <ChecksList result={result} />
              {result.certificate && (
                <div className="card card-hover p-7">
                  <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <h3 className="text-xl font-bold tracking-tight">{result.certificate.studentName}</h3>
                      <p className="text-[#6e6e73]">{result.certificate.degree}</p>
                    </div>
                    <StatusBadge status={result.certificate.status} />
                  </div>
                  <div className="grid gap-7 sm:grid-cols-[1fr_auto]">
                    <CertificateSummary certificate={result.certificate} />
                    <div className="flex flex-col items-center gap-3">
                      <QrImage certificateId={result.certificate.id} />
                      <p className="flex items-center gap-1.5 text-xs font-medium text-[#6e6e73]">
                        <QrCode size={14} />
                        Scan to verify
                      </p>
                      <CopyButton value={result.certificate.id} label="Copy ID" />
                      <Link
                        href={`/certificate/${result.certificate.id}`}
                        className="btn-secondary btn-sm"
                      >
                        <Printer size={15} />
                        Print Certificate
                      </Link>
                      <button
                        className="btn-secondary btn-sm"
                        type="button"
                        onClick={() => result.certificate && downloadProofBundle(result.certificate)}
                      >
                        <Download size={15} />
                        Proof Bundle
                      </button>
                      <button
                        className="btn-secondary btn-sm"
                        type="button"
                        onClick={() => window.print()}
                      >
                        <FileCheck2 size={15} />
                        Print Report
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {state && view === "registry" && (
        <section>
          <h2 className="text-3xl font-bold tracking-tight">Certificate Registry</h2>
          <p className="mt-2 text-[#6e6e73]">Every issued certificate, in block order. Select one for full details.</p>
          <div className="card mt-6 flex flex-col gap-3 p-3 md:flex-row">
            <label className="relative flex-1">
              <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#6e6e73]" />
              <input
                className="input !border-0 !bg-[#f5f5f7] !py-3 !pl-11"
                placeholder="Search name, roll number, ID or degree"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>
            <Dropdown
              label="Filter by degree"
              className="md:w-64"
              value={degreeFilter}
              onChange={setDegreeFilter}
              options={[{ value: "all", label: "All degrees" }, ...degrees.map((degree) => ({ value: degree, label: degree }))]}
            />
            <Dropdown
              label="Filter by status"
              className="md:w-44"
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { value: "all", label: "All statuses" },
                { value: "active", label: "Active" },
                { value: "revoked", label: "Revoked" },
              ]}
            />
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_420px]">
            <div className="space-y-3">
              {filtered.length === 0 && (
                <div className="card p-8 text-center text-[#6e6e73]">No certificates match your filters.</div>
              )}
              {filtered.map((certificate) => (
                <button
                  key={certificate.id}
                  type="button"
                  onClick={() => setSelected(certificate)}
                  className={`card w-full p-5 text-left transition hover:ring-2 hover:ring-[#0071e3] ${
                    selected?.id === certificate.id ? "ring-2 ring-[#0071e3]" : ""
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-bold tracking-tight">{certificate.studentName}</p>
                      <p className="text-sm text-[#6e6e73]">
                        {certificate.rollNumber} · {certificate.degree}
                      </p>
                    </div>
                    <StatusBadge status={certificate.status} />
                  </div>
                  <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-[#424245]">
                    <span>
                      ID <span className="font-semibold">{certificate.id}</span>
                    </span>
                    <span>Block #{certificate.blockIndex}</span>
                    <span>CGPA {certificate.cgpa}</span>
                    <span className="hash">{shortHash(certificate.hash)}</span>
                  </div>
                </button>
              ))}
            </div>

            <div className="card h-fit p-7 lg:sticky lg:top-6">
              {selected ? (
                <>
                  <div className="mb-5 flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-xl font-bold tracking-tight">{selected.studentName}</h3>
                      <p className="text-sm text-[#6e6e73]">{selected.id}</p>
                    </div>
                    <StatusBadge status={selected.status} />
                  </div>
                  <div className="mb-6 flex justify-center">
                    <QrImage certificateId={selected.id} size={132} />
                  </div>
                  <CertificateSummary certificate={selected} />
                  <div className="mt-6 grid grid-cols-2 gap-3">
                    <button
                      className="btn-primary w-full"
                      type="button"
                      onClick={() => {
                        setQuery(selected.id);
                        runVerify(selected.id).catch(() => undefined);
                      }}
                    >
                      <ShieldCheck size={16} />
                      Verify
                    </button>
                    <Link href={`/certificate/${selected.id}`} className="btn-secondary w-full">
                      <Printer size={16} />
                      Print
                    </Link>
                    <button
                      className={`col-span-2 flex h-11 items-center justify-center rounded-full text-[15px] font-semibold ring-1 transition hover:-translate-y-px ${
                        selected.status === "active"
                          ? "bg-white text-[#d70015] ring-[#f5c6c6] hover:bg-[#fdecec]"
                          : "bg-[#248a3d] text-white ring-[#248a3d] hover:bg-[#1d7331] hover:shadow-[0_8px_20px_rgba(36,138,61,0.3)]"
                      }`}
                      type="button"
                      onClick={() => { setStatusTarget(selected); setStatusReason(""); setStatusError(""); }}
                    >
                      {selected.status === "active" ? "Revoke Certificate" : "Reinstate Certificate (Unrevoke)"}
                    </button>
                  </div>
                </>
              ) : (
                <div className="py-10 text-center text-[#6e6e73]">
                  <BadgeCheck size={36} className="mx-auto text-[#d2d2d7]" />
                  <p className="mt-3 font-medium">Select a certificate to see its QR code, hashes and actions.</p>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {state && view === "chain" && (
        <section>
          <h2 className="text-3xl font-bold tracking-tight">Chain Explorer</h2>
          <p className="mt-2 max-w-2xl text-[#6e6e73]">
            Each block stores the hash of the block before it. Change any earlier certificate
            and every later link breaks. Select a block to inspect it.
          </p>
          <div className="mt-8 space-y-0">
            <div className="card p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="flex items-center gap-2 font-bold tracking-tight">
                  <Blocks size={19} className="text-[#0071e3]" />
                  Genesis Block #0
                </h3>
                <span className="rounded-full bg-[#f5f5f7] px-3 py-1 text-sm font-semibold ring-1 ring-[#e5e5ea]">
                  Lahore Garrison University
                </span>
              </div>
              <p className="hash mt-3 text-[#424245]">{state.genesisHash}</p>
            </div>
            {state.certificates.map((certificate) => (
              <div key={certificate.id}>
                <div className="flex justify-center py-1 text-[#0071e3]">
                  <Link2 size={20} className="rotate-90" />
                </div>
                <div className="card p-6">
                  <button
                    type="button"
                    className="w-full text-left"
                    onClick={() =>
                      setExpandedBlock(expandedBlock === certificate.blockIndex ? null : certificate.blockIndex)
                    }
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h3 className="font-bold tracking-tight">
                        Block #{certificate.blockIndex} · {certificate.studentName}
                      </h3>
                      <StatusBadge status={certificate.status} />
                    </div>
                    <div className="mt-3 grid gap-2 text-sm text-[#424245] sm:grid-cols-3">
                      <span>
                        Certificate <span className="font-semibold">{certificate.id}</span>
                      </span>
                      <span>Nonce {certificate.nonce}</span>
                      <span>{new Date(certificate.timestamp).toLocaleString("en-GB", { timeZone: "Asia/Karachi" })} PKT</span>
                    </div>
                    <p className="hash mt-3 text-[#424245]">Hash {certificate.hash}</p>
                    <p className="hash mt-1 text-[#6e6e73]">Previous {certificate.previousHash}</p>
                  </button>
                  {expandedBlock === certificate.blockIndex && (
                    <div className="mt-6 border-t border-[#f2f2f7] pt-6">
                      <CertificateSummary certificate={certificate} />
                      <div className="mt-5 flex flex-wrap gap-3">
                        <CopyButton value={certificate.hash} label="Copy Hash" />
                        <CopyButton value={certificate.signature} label="Copy Signature" />
                        <button
                          className="btn-primary btn-sm"
                          type="button"
                          onClick={() => {
                            setQuery(certificate.id);
                            runVerify(certificate.id).catch(() => undefined);
                          }}
                        >
                          Verify This Block
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {state && view === "admin" && (
        <AdminPanel
          state={state}
          loggedIn={adminLoggedIn}
          onAuthChange={setAdminLoggedIn}
          onChanged={refresh}
          onIssued={(record) => {
            setSelected(record);
            setQuery(record.id);
            setView("registry");
          }}
        />
      )}

      {state && view === "security" && <SecurityPanel state={state} onChanged={refresh} />}

      {state && view === "student" && (
        <section className="mx-auto my-auto w-full max-w-3xl py-6">
          <h2 className="flex items-center gap-3 text-3xl font-bold tracking-tight">
            <UserRound size={30} className="text-[#0071e3]" />
            Student Portfolio
          </h2>
          <p className="mt-2 text-[#6e6e73]">
            Every certificate for one roll number, in one shareable page. No wallet, no account.
          </p>
          <form
            className="card mt-6 p-3"
            onSubmit={(event) => event.preventDefault()}
          >
            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                className="input flex-1 !border-0 !bg-[#f5f5f7] !py-3.5"
                placeholder="Roll number, for example FA-2023-BSCS-261"
                value={studentRoll}
                onChange={(event) => setStudentRoll(event.target.value)}
                aria-label="Student roll number"
              />
              <CopyButton
                value={typeof window !== "undefined" ? `${window.location.origin}/student/${studentRoll.trim().toUpperCase()}` : ""}
                label="Copy Portfolio Link"
              />
            </div>
          </form>
          <div className="mt-4 flex flex-wrap gap-2">
            {state.certificates.slice(0, 6).map((c) => (
              <button
                key={c.id}
                type="button"
                className="rounded-full bg-white px-3 py-1.5 text-sm font-semibold ring-1 ring-[#e5e5ea] transition hover:ring-[#0071e3]"
                onClick={() => setStudentRoll(c.rollNumber)}
              >
                {c.studentName.split(" ")[0]} {c.rollNumber}
              </button>
            ))}
          </div>
          {(() => {
            const roll = studentRoll.trim().toUpperCase();
            const mine = roll
              ? state.certificates.filter((c) => c.rollNumber.toUpperCase() === roll)
              : [];
            if (!roll) {
              return <div className="card mt-8 p-8 text-center text-[#6e6e73]">Enter a roll number to open the portfolio.</div>;
            }
            if (mine.length === 0) {
              return <div className="card mt-8 p-8 text-center text-[#6e6e73]">No certificates on chain for {roll}.</div>;
            }
            return (
              <div className="mt-8 space-y-5">
                <div className="card card-hover p-7">
                  <h3 className="text-2xl font-bold tracking-tight">{mine[0].studentName}</h3>
                  <p className="mt-1 text-[#6e6e73]">{roll} · {mine[0].university}</p>
                  <p className="mt-3 text-sm font-semibold text-[#248a3d]">
                    {mine.filter((c) => c.status === "active").length} active, {mine.filter((c) => c.status === "revoked").length} revoked, all sealed on chain.
                  </p>
                </div>
                {mine.map((certificate) => (
                  <div key={certificate.id} className="card card-hover p-7">
                    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h4 className="text-lg font-bold tracking-tight">{certificate.degree}</h4>
                        <p className="text-sm text-[#6e6e73]">{certificate.id} · Block #{certificate.blockIndex}</p>
                      </div>
                      <StatusBadge status={certificate.status} />
                    </div>
                    <div className="grid gap-6 sm:grid-cols-[1fr_auto]">
                      <CertificateSummary certificate={certificate} />
                      <div className="flex w-[150px] flex-col items-stretch gap-3">
                        <div className="flex justify-center"><QrImage certificateId={certificate.id} size={124} /></div>
                        <button className="btn-primary btn-sm w-full" type="button" onClick={() => { setQuery(certificate.id); runVerify(certificate.id).catch(() => undefined); }}>
                          <ShieldCheck size={15} />
                          Verify
                        </button>
                        <Link href={`/certificate/${certificate.id}`} className="btn-secondary btn-sm w-full">
                          <Printer size={15} />
                          Print
                        </Link>
                        <button className="btn-secondary btn-sm w-full" type="button" onClick={() => downloadProofBundle(certificate)}>
                          <Download size={15} />
                          Proof Bundle
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            );
          })()}
        </section>
      )}

      {state && view === "issuer" && (
        <section className="mx-auto my-auto w-full max-w-3xl py-6">
          <h2 className="flex items-center gap-3 text-3xl font-bold tracking-tight">
            <Building2 size={30} className="text-[#0071e3]" />
            Issuer Profile
          </h2>
          <p className="mt-2 text-[#6e6e73]">
            The public identity of the issuing institution. Anyone can confirm who sealed a
            certificate and whether the chain is intact.
          </p>
          <div className="card mt-8 p-7">
            <h3 className="text-2xl font-bold tracking-tight">Lahore Garrison University</h3>
            <p className="mt-1 text-[#6e6e73]">Registrar Office, LGU · Permissioned university chain</p>
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              {[
                [String(state.stats.totalCertificates), "Certificates issued"],
                [String(state.stats.active), "Active"],
                [String(state.stats.revoked), "Revoked"],
                [String(state.stats.blocks), "Blocks with genesis"],
                [String(state.stats.verifications), "Verifications run"],
                [state.chainValid ? "Valid" : "Broken", "Chain status"],
              ].map(([value, label]) => (
                <div key={label} className="rounded-3xl bg-[#f5f5f7] p-5 text-center ring-1 ring-[#e5e5ea]">
                  <p className="text-3xl font-bold tracking-tight">{value}</p>
                  <p className="mt-1 text-sm font-medium text-[#6e6e73]">{label}</p>
                </div>
              ))}
            </div>
            <div className="mt-7 space-y-5 text-[15px]">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#6e6e73]">Genesis Hash</p>
                <p className="hash mt-1 text-[#424245]">{state.genesisHash}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#6e6e73]">Chain Head Hash</p>
                <p className="hash mt-1 text-[#424245]">{state.certificates[state.certificates.length - 1]?.hash ?? state.genesisHash}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#6e6e73]">Issuer Public Keys On Chain</p>
                <p className="mt-1 font-semibold">
                  {new Set(state.certificates.map((c) => c.issuerPublicKey)).size} Ed25519 key{new Set(state.certificates.map((c) => c.issuerPublicKey)).size === 1 ? "" : "s"}, stored with every block so old certificates survive key rotation.
                </p>
                {[...new Set(state.certificates.map((c) => c.issuerPublicKey))].map((key) => (
                  <p key={key} className="hash mt-2 text-[#424245]">{key.slice(0, 32)}...{key.slice(-16)}</p>
                ))}
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#6e6e73]">Degrees Issued</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {degrees.map((degree) => (
                    <span key={degree} className="rounded-full bg-[#f5f5f7] px-3 py-1.5 text-sm font-semibold ring-1 ring-[#e5e5ea]">
                      {degree} · {state.certificates.filter((c) => c.degree === degree).length}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {state && view === "proof" && (
        <section className="mx-auto my-auto w-full max-w-3xl py-6">
          <h2 className="flex items-center gap-3 text-3xl font-bold tracking-tight">
            <FileCheck2 size={30} className="text-[#0071e3]" />
            Proof Bundle Checker
          </h2>
          <p className="mt-2 text-[#6e6e73]">
            Paste or upload an exported proof bundle. Hash, Merkle root, chain link and
            signature are recomputed from the bundle alone, without trusting the live database.
          </p>
          <div className="card mt-6 p-5">
            <textarea
              className="input min-h-44 font-mono text-sm"
              placeholder="Paste the proof bundle JSON here"
              value={proofText}
              onChange={(event) => setProofText(event.target.value)}
              aria-label="Proof bundle JSON"
            />
            <div className="mt-4 flex flex-wrap gap-3">
              <button className="btn-primary" type="button" disabled={!proofText.trim()} onClick={() => checkProofBundle().catch(() => setProofError("Proof check failed."))}>
                <ShieldCheck size={17} />
                Check Proof Bundle
              </button>
              <label className="btn-secondary cursor-pointer">
                <Upload size={16} className="text-[#0071e3]" />
                Upload Bundle File
                <input
                  type="file"
                  accept="application/json,.json"
                  className="hidden"
                  onChange={async (event) => {
                    const file = event.target.files?.[0];
                    if (file) setProofText(await file.text());
                  }}
                />
              </label>
              <button
                className="btn-secondary"
                type="button"
                onClick={() => {
                  const first = state.certificates[0];
                  if (first) downloadProofBundle(first);
                }}
              >
                <Download size={16} className="text-[#0071e3]" />
                Download Demo Bundle
              </button>
            </div>
            {proofError && <p className="mt-4 rounded-2xl bg-[#fdecec] px-4 py-3 font-medium text-[#7f1d1d]">{proofError}</p>}
          </div>
          {proofResult && (
            <div className="mt-8 space-y-5">
              <VerdictBanner result={proofResult} />
              <ChecksList result={proofResult} />
              {proofResult.certificate && (
                <div className="card card-hover p-7">
                  <h3 className="mb-5 text-xl font-bold tracking-tight">{proofResult.certificate.studentName}</h3>
                  <CertificateSummary certificate={proofResult.certificate} />
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {state && view === "team" && (
        <section>
          <h2 className="flex items-center gap-3 text-3xl font-bold tracking-tight">
            <Users size={30} className="text-[#0071e3]" />
            Built by Six
          </h2>
          <p className="mt-2 max-w-2xl text-[#6e6e73]">
            One module per member. In the presentation, each member explains their own module
            and answers viva questions on it.
          </p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {TEAM.map((member, index) => (
              <div key={member.roll} className="card p-6">
                <p className="text-sm font-bold text-[#0071e3]">Module {index + 1}</p>
                <h3 className="mt-2 font-bold tracking-tight">{member.module}</h3>
                <p className="mt-2 font-semibold">{member.owner}</p>
                <p className="text-sm text-[#6e6e73]">{member.roll}</p>
                <p className="mt-3 text-[15px] leading-relaxed text-[#424245]">{member.detail}</p>
              </div>
            ))}
          </div>
          <div className="card mt-6 p-7">
            <h3 className="font-bold tracking-tight">Architecture in one view</h3>
            <p className="mt-3 leading-relaxed text-[#424245]">
              Next.js frontend and API routes, a TypeScript blockchain core ported from the
              Information Security OEL, Supabase Postgres for persistence with a seeded demo
              fallback, QR codes linking to public verification, Ed25519 issuer signatures,
              and an audit log over every sensitive action. This is a permissioned university
              chain by design: only the registrar issues, and no crypto wallet is needed.
            </p>
          </div>
        </section>
      )}

      </div>

      {statusTarget && (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center" role="dialog" aria-modal="true" aria-label={statusTarget.status === "active" ? "Revoke certificate" : "Reinstate certificate"}>
          <button type="button" className="absolute inset-0 h-full w-full bg-black/45" onClick={() => setStatusTarget(null)} aria-label="Cancel" />
          <div className="sheet-up relative w-full max-w-md rounded-[28px] bg-white p-7 shadow-2xl">
            <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${statusTarget.status === "active" ? "bg-[#fdecec] text-[#d70015]" : "bg-[#e8f6ec] text-[#248a3d]"}`}>
              <ShieldCheck size={22} />
            </span>
            <h3 className="mt-5 text-2xl font-bold tracking-tight">
              {statusTarget.status === "active" ? "Revoke certificate?" : "Reinstate certificate?"}
            </h3>
            <p className="mt-2 text-[15px] leading-relaxed text-[#6e6e73]">
              {statusTarget.studentName} · {statusTarget.id}. The sealed block is never edited,
              only the status verifiers see will change.
            </p>
            {statusTarget.status === "active" && (
              <label className="mt-5 block">
                <span className="mb-1.5 block text-sm font-semibold text-[#424245]">Reason shown to verifiers</span>
                <input
                  className="input"
                  placeholder="e.g. Degree withdrawn after review"
                  value={statusReason}
                  onChange={(event) => setStatusReason(event.target.value)}
                  autoFocus
                />
              </label>
            )}
            {statusError && (
              <p className="mt-4 rounded-2xl bg-[#fdecec] px-4 py-3 text-sm font-medium text-[#7f1d1d]">{statusError}</p>
            )}
            <div className="mt-6 grid grid-cols-2 gap-3">
              <button type="button" className="btn-secondary w-full" onClick={() => setStatusTarget(null)} disabled={statusBusy}>
                Cancel
              </button>
              <button
                type="button"
                className={`flex h-11 w-full items-center justify-center rounded-full font-semibold text-white transition hover:-translate-y-px active:scale-[0.98] disabled:opacity-50 ${
                  statusTarget.status === "active"
                    ? "bg-[#d70015] hover:bg-[#b50012] hover:shadow-[0_8px_20px_rgba(215,0,21,0.3)]"
                    : "bg-[#248a3d] hover:bg-[#1d7331] hover:shadow-[0_8px_20px_rgba(36,138,61,0.3)]"
                }`}
                onClick={confirmStatusChange}
                disabled={statusBusy}
              >
                {statusBusy ? "Working..." : statusTarget.status === "active" ? "Revoke" : "Reinstate"}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="pop-in fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full bg-[#1d1d1f] px-5 py-3 text-sm font-semibold text-white shadow-2xl">
          <BadgeCheck size={17} className="text-[#30d158]" />
          {toast}
        </div>
      )}

      <footer className="no-print mt-auto border-t border-[#e5e5ea] pt-8 [margin-top:auto] text-center text-sm text-[#6e6e73]">
        <p className="font-semibold text-[#1d1d1f]">A project by Group 3 (HMAS)</p>
        <p className="mt-1.5">CertChain · Information Security Lab · Lahore Garrison University · BSCS 7th Semester, Section G</p>
      </footer>
    </main>
  );
}
