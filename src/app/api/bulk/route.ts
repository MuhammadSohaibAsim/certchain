import { NextResponse } from "next/server";
import { isAdminRequest } from "@/modules/admin-issuance/auth";
import { issueCertificate } from "@/modules/database-backend/store";
import type { CertificateInput } from "@/lib/types";


/**
 * Bulk CSV import for a graduating class.
 * Expected header: studentName,rollNumber,degree,department,cgpa,issueDate,university
 */
export async function POST(request: Request) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: "Registrar login required." }, { status: 401 });
  }
  const body = (await request.json().catch(() => ({}))) as { csv?: string };
  const csv = String(body.csv ?? "").trim();
  if (!csv) return NextResponse.json({ error: "Paste CSV data first." }, { status: 400 });
  const lines = csv.split(/\r?\n/).filter((line) => line.trim());
  const header = lines[0].split(",").map((cell) => cell.trim());
  const expected = ["studentName", "rollNumber", "degree", "department", "cgpa", "issueDate", "university"];
  const missing = expected.filter((field) => !header.includes(field));
  if (missing.length > 0) {
    return NextResponse.json(
      { error: `CSV header is missing: ${missing.join(", ")}. Expected: ${expected.join(",")}` },
      { status: 400 },
    );
  }
  const issued: string[] = [];
  const errors: string[] = [];
  for (const line of lines.slice(1, 51)) {
    const cells = line.split(",").map((cell) => cell.trim());
    const input = {} as CertificateInput;
    expected.forEach((field) => {
      input[field as keyof CertificateInput] = cells[header.indexOf(field)] ?? "";
    });
    if (Object.values(input).some((value) => !value)) {
      errors.push(`Skipped incomplete row: ${line.slice(0, 60)}`);
      continue;
    }
    try {
      const record = await issueCertificate(input, "Registrar (bulk import)");
      issued.push(record.id);
    } catch (error) {
      errors.push(error instanceof Error ? error.message : "Row failed.");
    }
  }
  return NextResponse.json({ issued, errors });
}
