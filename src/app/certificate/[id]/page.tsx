import { Suspense } from "react";
import { CertificatePrint } from "@/components/CertificatePrint";

async function CertificateContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CertificatePrint certificateId={decodeURIComponent(id)} />;
}

export default function CertificatePage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<main className="px-5 py-20 text-center text-[#6e6e73]">Loading certificate...</main>}>
      <CertificateContent params={params} />
    </Suspense>
  );
}
