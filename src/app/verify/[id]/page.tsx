import { Suspense } from "react";
import { CertChainApp } from "@/components/CertChainApp";

async function VerifyContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CertChainApp initialView="verify" initialQuery={decodeURIComponent(id)} />;
}

export default function VerifyPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<main className="px-5 py-20 text-center text-[#6e6e73]">Loading verification...</main>}>
      <VerifyContent params={params} />
    </Suspense>
  );
}
