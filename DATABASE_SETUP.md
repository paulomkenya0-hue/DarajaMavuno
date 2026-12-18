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
