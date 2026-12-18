# DATABASE SETUP (Supabase)

## Migrations zilizopo

1. `20261127090000_admin_foundation.sql`
   - Profiles, memberships, locations, products, listings, audit
   - RLS policies za msingi
   - RPC: `dm_register`, `dm_submit_listing`, `dm_review_item`, `dm_market`

2. `20261127090100_nbs_locations.sql`
   - Data ya mikoa/wilaya/halmashauri/kata (NBS 2022)

3. `20261216090000_marketplace_upgrade.sql`
   - Upanuzi wa profiles (simu/eneo/kitambulisho)
   - Role `company_admin` (enum extension)
   - Jedwali: `dm_settings`, `dm_buyer_requests`, `dm_orders`, `dm_order_items`, `dm_transport_assignments`, `dm_messages`, `dm_notifications`
   - RLS policies za msingi kwa majedwali mapya
   - Function `private.dm_company_staff()`

## Mpangilio wa kuendesha

Endesha kwa mpangilio wa tarehe (oldest first) kwenye SQL Editor ya Supabase.

## Bootstrap Admin

1. Tengeneza user kwenye Supabase Auth (email confirmed).
2. Hariri `bootstrap_admin.sql` weka email sahihi.
3. Endesha SQL hiyo.
4. Ingia na kuwezesha MFA (mfumo wa msingi wa admin uliopo unategemea AAL2 kwa admin actions).

## Storage (binafsi)

Tumia `supabase/storage_setup.sql` kama mwongozo. Tengeneza buckets PRIVATE:
- `product-images`
- `kyc-documents`
- `delivery-proofs`

### Kanuni
- Picha za bidhaa zisionekane public hadi bidhaa iidhinishwe (tumia signed URL kupitia backend/business logic).
- Nyaraka za KYC zisiwe public kamwe.
- Weka RLS policies za `storage.objects` kwa umakini.

## Kumbuka za usalama

- Usitekeleze migrations kwenye production bila backup/approval.
- Usifute migrations zilizopo.
- Hakikisha `service_role` haipo frontend.
- Baada ya migration, jaribu RLS kwa role tofauti (seller/buyer/carrier/admin).

## Maeneo kwenye fomu ya usajili

Kwa Supabase iliyokwisha kuandaliwa, endesha migration mpya
`supabase/migrations/20261218090000_registration_locations.sql`
kwenye SQL Editor kabla ya kutumia toleo hili kwa usajili halisi.
Migration inahitaji jedwali za msingi na data ya NBS kutoka
`20261127090000_admin_foundation.sql` na `20261127090100_nbs_locations.sql`.

Fomu ina Mkoa → Wilaya → Halmashauri → Kata/Shehia. Mtumiaji
anaandika jina la Kijiji/Mtaa. Supabase huhakiki mfuatano wa eneo na
kuhifadhi wasifu na ombi la uanachama ndani ya usajili wa akaunti.
Mpangilio wa uthibitisho wa barua pepe unaendelea kusimamiwa kwenye Supabase Auth.

## Nyaraka na malipo ya oda

Tumia Supabase SQL Editor kuendesha migration ya
`20261218091000_documents_and_payments.sql` baada ya migrations za msingi,
eneo na mchakato wa oda (`20261216091000_reference_workflows_reconcile.sql`).
Kwa Supabase mpya tumia faili zilizopo kwenye `supabase/migrations` kwa mpangilio.
Toleo hili linaweka aina za enum zilizoongezwa kwenye transaction iliyokamilika
kabla ya kutumia aina hizo kuingiza bidhaa.

- Mnunuzi, mgavi na msafirishaji wanafungua **Nyaraka** baada ya kuingia.
  Wanapakia picha ya pasipoti, nyaraka za biashara na NIDA. Msafirishaji
  huongeza leseni ya udereva. Admin hufungua faili kwenye **Uthibitisho**
  na kuidhinisha akaunti baada ya kuhakiki.
- Mnunuzi aliyekubali ofa yenye stock iliyotengwa anawasilisha rejea kwenye
  **Malipo ya Oda**. Admin mwenye MFA huangalia rejea na kuthibitisha malipo
  kwenye **Fedha (Majaribio)**. Mgavi na msafirishaji huona hali ya malipo
  baada ya idhini. Mfumo huzuia hatua ya kuchukua mzigo kabla ya idhini.
- Bei ya ofa ndiyo msingi wa hesabu. Mnunuzi hulipa thamani ya bidhaa pamoja
  na usafiri. Kampuni hukata kamisheni kutoka thamani ya bidhaa kwa asilimia
  iliyowekwa kwenye ofa. Toleo hili linarekodi malipo yanayohakikiwa kwa mkono.
- Kwa uwasilishaji chagua **Onyesho → Dashibodi → Mnunuzi → Malipo ya Oda**,
  wasilisha DEMO-001, kisha badili jukumu kuwa **Admin** na uidhinishe kwenye
  **Fedha (Majaribio)**. Jaribu sehemu ya Nyaraka kwa faili la mfano.
