import { NextResponse } from "next/server";
import { isAdminRequest } from "@/modules/admin-issuance/auth";
import { issueCertificate } from "@/modules/database-backend/store";
import type { CertificateInput } from "@/lib/types";


const REQUIRED: Array<keyof CertificateInput> = [
  "studentName",
  "rollNumber",
  "degree",
  "department",
  "cgpa",
  "issueDate",
  "university",
];

export async function POST(request: Request) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: "Registrar login required." }, { status: 401 });
  }
  const body = (await request.json().catch(() => ({}))) as Partial<CertificateInput>;
  const input = {} as CertificateInput;
  for (const field of REQUIRED) {
    const value = String(body[field] ?? "").trim();
    if (!value) {
      return NextResponse.json({ error: `Missing field: ${field}.` }, { status: 400 });
    }
    input[field] = value;
  }
  const cgpa = Number(input.cgpa);
  if (Number.isNaN(cgpa) || cgpa < 0 || cgpa > 4) {
    return NextResponse.json({ error: "CGPA must be between 0.00 and 4.00." }, { status: 400 });
  }
  try {
    const record = await issueCertificate(input, "Registrar");
    return NextResponse.json(record, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Issuing failed." },
      { status: 500 },
    );
  }
}
