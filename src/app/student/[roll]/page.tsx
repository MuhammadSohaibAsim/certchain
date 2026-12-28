import { Suspense } from "react";
import { CertChainApp } from "@/components/CertChainApp";

async function StudentContent({ params }: { params: Promise<{ roll: string }> }) {
  const { roll } = await params;
  return <CertChainApp initialView="student" initialQuery={decodeURIComponent(roll)} />;
}

export default function StudentPage({ params }: { params: Promise<{ roll: string }> }) {
  return (
    <Suspense fallback={<main className="px-5 py-20 text-center text-[#6e6e73]">Loading student portfolio...</main>}>
      <StudentContent params={params} />
    </Suspense>
  );
}
