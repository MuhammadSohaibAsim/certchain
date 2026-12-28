# CertChain - Group 3 (HMAS)

Blockchain Certificate Verification System. Information Security Lab project, Lahore Garrison University, BSCS 7th Semester, Section G.

Live: https://certchain-hmas.vercel.app (Supabase connected)

CertChain issues academic certificates as mined blockchain blocks with QR codes. Anyone can verify a certificate by ID, roll number or QR scan. Verification runs six visible checks: record exists, SHA-256 hash matches, Merkle root matches, chain link intact, Ed25519 issuer signature valid, and status active. Editing any certificate field breaks the hash and the certificate fails verification. Certificates can be revoked without rewriting the chain.

Extra surfaces: a student portfolio page per roll number at `/student/<roll>`, a public issuer profile at `/issuer`, and an exportable JSON proof bundle that can be re-verified at `/proof` without trusting the live database. Verification results can also be printed as a report. No crypto wallet or account is needed for any of it.

## Team and modules

| Module | Owner | Roll |
|--------|-------|------|
| Frontend and Verification Portal | Muhammad Abdullah | FA-2023-BSCS-261 |
| Blockchain Core Engine | Husnain Ayyub | FA-2023-BSCS-282 |
| Database and Backend APIs | Muhammad Sohaib Asim | FA-2023-BSCS-278 |
| Admin, Auth and Certificate Issuance | Hafiz Muhammad Hamza Khalid | FA-2023-BSCS-283 |
| QR and Digital Certificate | Muneeb Maroof | FA-2023-BSCS-247 |
| Security, Audit and Analytics | Abdul Moeez | FA-2023-BSCS-276 |

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

Without Supabase environment variables the app runs in seeded demo mode and labels itself as demo mode in the UI. Demo data resets when the server restarts.

## Supabase mode

1. Create a free Supabase project.
2. Run `supabase/migrations/001_certchain.sql` in the Supabase SQL editor.
3. Copy `.env.example` to `.env.local` and fill in the project URL and service role key. Never commit `.env.local`.
4. Restart the app. The UI badge changes from Demo mode to Supabase connected.

## Tests

```bash
npm test
npm run build
```

Tests cover proof of work, chain linking, tamper detection, forged signatures, revoked status and proof bundle verification.

## Docs

- `docs/BUILD-PLAN.md` phases, features, design direction, honest limitations
- `docs/REFERENCES.md` GitHub projects studied and decisions taken from them

## Security notes

- Admin actions require the registrar passcode, checked on the server, stored as an httpOnly cookie.
- The issuer Ed25519 private key should be supplied through `CERTCHAIN_ISSUER_PRIVATE_KEY` in production and kept in a KMS or HSM. Each certificate stores the issuer public key used to sign it, so verification keeps working across key rotation.
- This is a permissioned prototype chain run by the university. See limitations in the build plan.
