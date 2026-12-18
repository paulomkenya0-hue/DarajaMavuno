# SETUP GUIDE (DarajaMavuno)

## 1. Mahitaji
- Node.js 18+ (imeshakaguliwa kwenye mfumo huu)
- Akaunti ya Supabase (kwa mfumo halisi)
- Browser ya kisasa (Chrome/Edge/Firefox)

## 2. Kuweka mradi

```bash
npm install
cp .env.example .env.local
```

Hariri `.env.local`:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_OR_ANON_KEY
```

## 3. Kuendesha maendeleo (development)

```bash
npm run dev
```

## 4. Kujenga production build

```bash
npm run build
npm run preview
```

## 5. Supabase (mpangilio wa msingi)

Katika Supabase SQL Editor, endesha migrations kwa mpangilio:
1. `supabase/migrations/20261127090000_admin_foundation.sql`
2. `supabase/migrations/20261127090100_nbs_locations.sql`
3. `supabase/migrations/20261216090000_marketplace_upgrade.sql`

Kisha:
- Tengeneza admin user katika Authentication.
- Tumia `bootstrap_admin.sql` (badilisha email) kumpa admin role.

## 6. Demo Mode

- Mfumo una kitufe cha **Onyesho** kwenye header.
- Bila Supabase iliyosanidiwa, demo mode inaweza kuwashwa moja kwa moja.
- Demo data hihifadhiwi kwenye database.

## 7. Vidokezo vya Windows

Ikiwa PowerShell inazuia `npm.ps1`, tumia:
```bash
cmd /c "npm run dev"
cmd /c "npm run build"
```
