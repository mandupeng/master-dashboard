# Master Dashboard

Personal 9-goal execution dashboard with real-time cloud persistence and multi-device synchronization.

## Architecture & Design Principles
- **Frontend**: TypeScript + React 18 + Chakra UI v2 (Swiss 8pt Modular Grid, Pretendard Variable + Inter, Dark/Light semantic tokens) + Vite 6.
- **Backend**: Node.js 22 + Express + Firebase Admin SDK (Cloud Firestore transactional mutations + Server-Sent Events real-time stream).
- **SSOT & DRY**: Shared `shared/` modules (`constants.js`, `calculations.js`, `mutations.js`, `types.ts`) power both frontend optimistic updates/rendering and backend validation/transactions.
- **Privacy**: No user account login required; protected by a 1-time per-device passcode (scrypt-hashed in Firestore with HMAC session cookie & rate limiting). Personal seed data is seeded directly into Firestore and never committed to source control.

## Scripts
```bash
bun install
bun run typecheck
bun test
bun run build
npm start
```
