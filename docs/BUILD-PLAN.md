# CertChain Build Plan

Deadline: Monday 21 December 2026, 11:59 PM PKT
Course: Information Security Lab, Lahore Garrison University, BSCS 7th Semester, Section G
Repository: private, mabdullahkhan-dev/certchain

## Product in one line

CertChain lets a university issue academic certificates as mined blockchain blocks with QR codes, so any employer can verify in seconds whether a certificate is genuine, revoked, or tampered.

## Design direction

Light minimal Apple style, based on the Grimgar reference Abdullah likes.

- Page background: #F2F2F7
- Cards: white #FFFFFF, large radius, hairline border #E5E5EA, soft shadow
- Text: #1D1D1F primary, #6E6E73 secondary
- Primary accent: Apple blue #0071E3, used sparingly
- Verified: green #248A3D. Fake or revoked: red #D70015. Warning: orange #B25000
- Flat solid colours, no gradients in the chrome, generous whitespace, system sans feel
- Phone first: every screen must work at 390px width for the demo

## Six modules, one per member

| # | Module | Owner | Roll | What they explain in viva |
|---|--------|-------|------|---------------------------|
| 1 | Frontend and Verification Portal | Muhammad Abdullah | FA-2023-BSCS-261 | UI, verify flow, result states, responsive design |
| 2 | Blockchain Core Engine | Husnain Ayyub | FA-2023-BSCS-282 | Blocks, SHA-256, proof of work, chain validation, Merkle root |
| 3 | Database and Backend APIs | Muhammad Sohaib Asim | FA-2023-BSCS-278 | Supabase schema, API routes, data layer, demo fallback |
| 4 | Admin, Auth and Certificate Issuance | Hafiz Muhammad Hamza Khalid | FA-2023-BSCS-283 | Registrar login, role checks, issue form, bulk CSV import |
| 5 | QR and Digital Certificate | Muneeb Maroof | FA-2023-BSCS-247 | QR generation, camera scan, printable certificate, PDF print |
| 6 | Security, Audit and Analytics | Abdul Moeez | FA-2023-BSCS-276 | Digital signatures, tamper demo, audit log, analytics, testing |

Surname confirmed by Abdullah on 20 Dec 2026: Muneeb Maroof, FA-2023-BSCS-247.

## Phases

### Phase 0: Foundation
GitHub reference research, private repo, Next.js scaffold, design tokens, module map, this plan.
Check: app builds, repo exists and is private.

### Phase 1: Blockchain core
Certificate data model, canonical hashing, proof of work mining, Merkle root over certificate fields, Ed25519 issuer signature, chain validation, tamper detection, unit tests.
Check: tests prove a valid chain passes and an edited certificate fails.

### Phase 2: Database and APIs
Supabase schema with row level security notes, repository layer with Supabase mode and seeded demo mode, API routes for state, verify, issue, revoke, tamper simulation, audit and verification logs, admin passcode auth with httpOnly cookie.
Check: API issue then verify returns all checks passed. Wrong passcode is rejected.

### Phase 3: Main UI
Dashboard with chain health and stats, verify portal, certificates registry with search and filters, certificate detail, chain explorer, team and how it works pages.
Check: phone width screenshots, no overflow, build passes.

### Phase 4: QR, certificate, security features
QR code per certificate linking to the verify page, camera QR scanning where the browser supports it, printable certificate with print stylesheet, revoke and reinstate with reason, tamper simulation sandbox, analytics charts, CSV bulk import and export.
Check: QR opens the right verify result, tamper demo shows Fake, revoked shows Revoked.

### Phase 5: Deploy and demo readiness
Seed realistic demo certificates including the six group members, deploy to Vercel, connect Supabase environment variables, live checks on desktop and phone, demo script with exact clicks and fallback plan if Wi-Fi fails.
Check: live URL verified, demo IDs written down.

### Phase 6: Slides and viva
Presentation deck in the same light minimal style, one module slide per member, architecture and security slides, live demo slide, limitations and future work, viva question bank split by module, rehearsal script.
Check: every member can explain their module in two minutes.

## Feature list

- Issue certificate as a mined block with proof of work
- SHA-256 hash linking each block to the previous block
- Merkle root over certificate fields
- Ed25519 digital signature by the issuer, verified on every check
- Verify by certificate ID, QR link, or camera scan
- Five visible verification checks: record exists, hash matches, chain link intact, signature valid, status active
- Revoke and reinstate with reason, without rewriting the block
- Tamper simulation sandbox that proves editing breaks verification
- Chain explorer with block detail and copyable hashes
- Certificates registry with search, degree and status filters
- Admin dashboard with stats and recent activity
- Audit log for issue, revoke, login and verification attempts
- Analytics: issuances by degree, verification outcomes
- Bulk CSV import for a graduating class, CSV and JSON export
- Printable certificate with QR code
- Team page mapping modules to members
- Supabase persistence when configured, seeded demo mode otherwise, clearly labelled in the UI

## Honest limitations for viva

- This is a permissioned prototype chain run by the university, not a public decentralised network. That is a deliberate choice: only the registrar may issue, and no crypto wallet or gas fees are needed for a demo.
- In production the issuer private key belongs in a KMS or HSM, the admin login becomes proper accounts with MFA, and the chain head hash should be anchored publicly so even the university cannot quietly rewrite history.
- Demo mode data resets on server restart. Supabase mode is the persistent mode.

## References studied

See docs/REFERENCES.md. Ideas were taken at feature level only. No code was copied.
