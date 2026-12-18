-- Storage recommendation (run in Supabase SQL editor / dashboard as needed)
-- Create PRIVATE buckets: product-images, kyc-documents, delivery-proofs
-- Do NOT make these public. Use signed URLs for approved/authorized access only.

-- Example policies after creating buckets:
-- insert into storage.buckets (id,name,public) values ('product-images','product-images',false) on conflict do nothing;
-- insert into storage.buckets (id,name,public) values ('kyc-documents','kyc-documents',false) on conflict do nothing;
-- insert into storage.buckets (id,name,public) values ('delivery-proofs','delivery-proofs',false) on conflict do nothing;

-- Note: tailor storage.objects RLS to your auth model before production.

-- Verification documents bucket (reference-compatible private storage).
-- Only the owner (pending/returned buyer/carrier) may upload; admin or owner may read.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('dm-verification','dm-verification',false,5000000,
        array['image/jpeg','image/png','application/pdf'])
on conflict (id) do nothing;

create or replace function private.dm_can_upload_document(p_path text) returns boolean
language sql stable security definer set search_path=''
as $$
 select auth.uid() is not null
    and split_part(p_path,'/',1)=auth.uid()::text
    and split_part(p_path,'/',2) in ('buyer','carrier')
    and split_part(p_path,'/',3) in ('passport','business','nida')
    and cardinality(string_to_array(p_path,'/'))=3
    and exists (
      select 1 from public.dm_memberships m
      where m.user_id=auth.uid() and m.role::text=split_part(p_path,'/',2)
        and m.state in ('pending','returned')
    );
$$;
revoke all on function private.dm_can_upload_document(text) from public,anon;
grant execute on function private.dm_can_upload_document(text) to authenticated;

drop policy if exists dm_verification_read on storage.objects;
create policy dm_verification_read on storage.objects for select to authenticated
using (bucket_id='dm-verification' and
       (split_part(name,'/',1)=(select auth.uid())::text or (select private.dm_admin())));

drop policy if exists dm_verification_insert on storage.objects;
create policy dm_verification_insert on storage.objects for insert to authenticated
with check (bucket_id='dm-verification' and private.dm_can_upload_document(name));
