# DEPLOYMENT GUIDE (DarajaMavuno)

## 1. Pre-deployment checklist
- [ ] Confirm `.env.local` is NOT committed
- [ ] Confirm Supabase URL + publishable key are set for production build
- [ ] Run SQL migrations in order on staging first
- [ ] Test RLS with seller/buyer/carrier/admin accounts
- [ ] Create private storage buckets and policies
- [ ] Confirm no service role key in frontend
- [ ] Run `npm run build`

## 2. Build

```bash
npm install
npm run build
```

Output: `dist/`

## 3. Hosting (static frontend)

You can deploy `dist/` to any static host (Netlify, Vercel static, Cloudflare Pages, cPanel static hosting, etc.).

### SPA routing note
This app uses hash routing (`#/soko`, `#/dashibodi`) so no special server rewrite is required.

## 4. Supabase production setup

1. Create/confirm Supabase project
2. Apply migrations in order:
   - `20261127090000_admin_foundation.sql`
   - `20261127090100_nbs_locations.sql`
   - `20261216090000_marketplace_upgrade.sql`
3. Bootstrap admin using `bootstrap_admin.sql`
4. Configure Auth (email templates/confirmation as desired)
5. Enforce MFA for admin users (recommended)
6. Create private storage buckets:
   - `product-images`
   - `kyc-documents`
   - `delivery-proofs`
7. Add/validate storage RLS policies

## 5. Payments (future phase)

- Keep all payment integrations in sandbox until legal/business approval.
- Do not mark payments successful without gateway confirmation.
- Store transaction references and audit logs.

## 6. Post-deploy smoke test

- [ ] Home page loads
- [ ] Marketplace filters work
- [ ] Product detail opens
- [ ] Registration/login works
- [ ] Role dashboard loads
- [ ] Admin can review pending memberships/listings
- [ ] Demo mode toggle works
- [ ] No secrets exposed in browser bundle

## 7. Rollback / safety

- Do not delete old migrations.
- Apply additive migrations only.
- Backup database before production changes.
- Use staging environment before government/investor demo deployment.

## DarajaMavuno kwenye GitHub Pages

Kwenye repo ambayo GitHub Pages inapatikana, chagua **Settings → Pages →
Source → GitHub Actions**, kisha **Actions → DarajaMavuno Pages → Run workflow**.
Build hutumia njia za faili zinazofanya kazi kwenye URL yenye jina la repo.
Kwa onyesho pekee unaweza kuacha variables za Supabase wazi. Kwa kipindi cha
majaribio kilichounganishwa, weka repository variables
`VITE_SUPABASE_URL` na `VITE_SUPABASE_PUBLISHABLE_KEY`.
GitHub Pages kwenye repo binafsi huhitaji mpango unaoruhusu kipengele hicho.
