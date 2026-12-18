# TEST REPORT

Date: 2026-03-16
Project: DarajaMavuno (D:\Mkenya-Projects\DarajaMavuno)

## Environment
- OS: Windows (win32)
- Node: v24.13.0
- npm: 11.8.0
- Frontend stack: Vite 8 + vanilla JS

## Automated checks

### Build
- Command: `cmd /c "cd /d D:\Mkenya-Projects\DarajaMavuno && npm run build"`
- Result: PASS
- Output summary:
  - `dist/index.html` built
  - `dist/assets/index-*.css` built
  - `dist/assets/index-*.js` built

### Lint / Typecheck / Unit tests
- Lint: NOT CONFIGURED (no script)
- Typecheck: NOT CONFIGURED (no TypeScript setup)
- Unit/Integration tests: NOT CONFIGURED (no test script)

## Manual verification (static/code-level)
- Verified new SPA entry (`index.html` -> `src/main.js`) loads module structure.
- Verified routes exist for: home, market, product, requests, auth, dashboard, about/contact/faq/how.
- Verified demo mode toggle and demo data isolation in code.
- Verified image upload size validation (1MB) in product form logic.
- Verified admin review actions call existing `dm_review_item` RPC when not in demo mode.
- Verified Supabase client is publishable-key based (no service role in frontend).

## Not tested (blocked / requires environment)
- Live Supabase Auth registration/login against real project
- MFA admin flow end-to-end on real Supabase
- RLS policy behavior against real roles/data
- Storage upload + signed URL access for private images/documents
- Real order/payment/transport DB workflows (tables not deployed remotely in this session)

## Issues found and fixed during work
1. Build failed due wrong import path in `src/data/demo.js` (`./utils.js`)
   - Fix: changed to `../lib/utils.js`
   - Result: build passed after fix

## Remaining risks / gaps
- Advanced transactional order/matching/reservation workflows are not fully implemented.
- Some dashboard actions are demo/local-draft until DB migrations are applied and workflows wired.
- No PDF/Excel export implemented.
- Legacy unused files (`src.js`, `style.css`) remain for preservation.

## 2026-12-17 Integration pass (local only)

### Build
- `cmd //c "npm run build"` (Windows) PASS
- Vite v8.4.0: 63 modules transformed, `dist/assets/index-Buv-LBV5.js` produced.

### 1,000 kg maize scenario (400 + 500 + 100) - demo path
- Demo request board contains `req-1000-maize` with three supplier lines: 400 kg @850, 500 kg @900, 100 kg @900.
- Admin allocation builder pre-fills 400 / 500 / 100 and shows per-farmer quantity, price and totals before sending an offer.
- Buyer acceptance requires all supplier confirmations; in live mode this is enforced by `dm_request_step` RPC.
- Stock reservation (reserved_kg) is enforced server-side inside the `accept` branch of `dm_request_step`; transporter `collect` moves reserved -> collected; `deliver` -> delivered; buyer `receive` or `dispute` completes/opens issue.
- Company-only messaging UI is wired to `dm_company_threads` / `dm_company_send`; participants are isolated by the private table + `private.dm_request_participants` in SQL.
- CSV export is admin-only and exports only request-card summary fields (no private documents/contacts).

### Live Supabase
- NOT TESTED in this session. No remote migration/application performed. `.env.local` not exposed.
- Must verify after applying migration `20261216091000_reference_workflows_reconcile.sql` in order, with existing foundation/location/marketplace migrations already present.

### Unverified / remaining
- Apply migrations and storage setup remotely, then run authenticated end-to-end test with real approved buyer/seller/carrier/admin users.
- Verify RLS isolation for company threads and unauthorized step attempts.
- Verify Photo/KYC upload via private bucket with signed URLs.
- Finance pilot tab is clearly labeled; no "paid" state is shown unless a confirming backend RPC exists (not added here).

### Build re-check after CSV export fix
- `cmd //c "npm run build"` PASS - 63 modules transformed, `dist/assets/index-iky7hWP-.js` produced.
