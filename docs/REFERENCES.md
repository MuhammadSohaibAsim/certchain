# GitHub References Studied

Researched 20 December 2026. Feature ideas only, no code copied into CertChain.

| Project | Stars at research | Stack | What we learned |
|---------|-------------------|-------|-----------------|
| blockchain-certificates/cert-verifier-js | 114 | TypeScript | Blockcerts verification is shown as a checklist of separate checks. CertChain copies that idea: exists, hash, chain link, signature, status. |
| TasinIshmam/blockchain-academic-certificates | 83 | Hyperledger Fabric, Node | Clear issuer, student and verifier roles. Fabric is far too heavy for a one day lab demo, so CertChain uses its own permissioned chain. |
| BlockTechCert/BTCert | 31 | JavaScript, blockchain | QR code on the certificate for instant third party verification. |
| gauravsonii/HashScribe | 24 | On-chain credentials | Bulk generation from imported data. CertChain adds CSV bulk import for a graduating class. |
| arun664/Blockchain-based-Certificate-Authentication-System | 23 | Ethereum dApp | Typical student scope. Wallet and gas requirements make live demos fragile. |
| anshB1998/CertiCheck | 21 | Python | Simple hash based checking. CertChain goes further with proof of work, signatures and revocation. |
| Kowsick-063 QR authentication system | 1 | TypeScript | QR authentication framing matches our verify flow. |
| EtherCert-V2 | 1 | Ethereum, QR, PDF | QR plus PDF certificate pairing is expected by evaluators. |

## Decisions from the research

1. No Ethereum, Hyperledger or IPFS. They need wallets, testnet funds or heavy infrastructure and add demo risk without adding Information Security concepts beyond what our own chain already shows.
2. Verification as a visible checklist, borrowed from Blockcerts, because a teacher can see each security property pass or fail.
3. QR plus printable PDF certificate, because every comparable project has it and employers expect it.
4. Revocation as a first class status, because real credential systems must handle degrees withdrawn after issue.
5. Bulk CSV import, because issuing one by one does not look like a real registrar workflow.
