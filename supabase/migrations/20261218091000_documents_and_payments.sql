begin;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('dm-verification','dm-verification',false,5000000,
        array['image/jpeg','image/png','application/pdf'])
on conflict (id) do update set public=false, file_size_limit=excluded.file_size_limit, allowed_mime_types=excluded.allowed_mime_types;

create or replace function private.dm_can_upload_document(p_path text) returns boolean
language sql stable security definer set search_path=''
as $$
 select auth.uid() is not null
    and split_part(p_path,'/',1)=auth.uid()::text
    and split_part(p_path,'/',2) in ('buyer','carrier','seller')
    and split_part(p_path,'/',3) in ('passport','business','nida','license')
    and (split_part(p_path,'/',3)<>'license' or split_part(p_path,'/',2)='carrier')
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

drop policy if exists dm_verification_update on storage.objects;
create policy dm_verification_update on storage.objects for update to authenticated
using (bucket_id='dm-verification' and private.dm_can_upload_document(name))
with check (bucket_id='dm-verification' and private.dm_can_upload_document(name));

create or replace function private.dm_require_documents()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
  if new.state='approved' and old.state<>'approved' and new.role in ('buyer','seller','carrier')
    and (select count(*) from storage.objects o where o.bucket_id='dm-verification'
      and o.name in (new.user_id||'/'||new.role||'/passport',new.user_id||'/'||new.role||'/business',
        new.user_id||'/'||new.role||'/nida',new.user_id||'/'||new.role||'/license'))
      < (case when new.role='carrier' then 4 else 3 end) then
    raise exception 'Nyaraka zinazohitajika bado hazijakamilika.';
  end if;
  return new;
end;
$$;
revoke all on function private.dm_require_documents() from public;
drop trigger if exists dm_require_documents on public.dm_memberships;
create trigger dm_require_documents before update of state on public.dm_memberships
for each row execute function private.dm_require_documents();

create table if not exists public.dm_payment_reports (
  request_id uuid primary key references public.dm_market_requests(id),
  reference text not null check(length(reference) between 3 and 100),
  goods_tzs bigint not null,
  carrier_tzs bigint not null,
  rate_bps integer not null,
  commission_tzs bigint not null,
  approved_at timestamptz,
  approved_by uuid references public.dm_profiles(id)
);
create unique index if not exists dm_payment_reference_unique
on public.dm_payment_reports(lower(reference));
alter table public.dm_payment_reports enable row level security;
revoke all on public.dm_payment_reports from public, anon, authenticated;

create or replace function public.dm_report_payment(p_id uuid,p_reference text)
returns void language plpgsql security definer set search_path=''
as $$
declare r public.dm_market_requests%rowtype; goods bigint;
begin
  select * into strict r from public.dm_market_requests
  where id=p_id and buyer_id=auth.uid() and status='reserved' for update;
  if not private.dm_has_approved('buyer') then raise exception 'Akaunti ya mnunuzi haijaidhinishwa.'; end if;
  select sum(round(quantity*price)) into goods from public.dm_request_allocations where request_id=p_id;
  if goods is null or goods<=0 then raise exception 'Oda haina mgawanyo wenye bei.'; end if;
  insert into public.dm_payment_reports(request_id,reference,goods_tzs,carrier_tzs,rate_bps,commission_tzs)
  values(r.id,btrim(p_reference),goods,r.carrier_tzs,r.commission_bps,round(goods::numeric*r.commission_bps/10000));
end;
$$;

create or replace function public.dm_approve_payment(p_id uuid)
returns void language plpgsql security definer set search_path=''
as $$
begin
  if not private.dm_admin() then raise exception 'Admin mwenye MFA anahitajika.'; end if;
  perform 1 from public.dm_market_requests where id=p_id and status='reserved' for update;
  if not found then raise exception 'Oda haiko kwenye hatua ya malipo.'; end if;
  update public.dm_payment_reports set approved_at=now(),approved_by=auth.uid()
  where request_id=p_id and approved_at is null;
  if not found then raise exception 'Hakuna malipo mapya ya kuidhinisha.'; end if;
  insert into public.dm_request_events(request_id,actor,action) values(p_id,auth.uid(),'payment_approved');
end;
$$;

create or replace function public.dm_payment_board()
returns setof jsonb language sql stable security definer set search_path=''
as $$
 select jsonb_build_object('id',r.id,'product',p.name,'status',r.status,
 'paid',m.approved_at is not null)
 || case when private.dm_admin() or r.buyer_id=auth.uid() then jsonb_build_object(
 'reference',m.reference,'goods',coalesce(m.goods_tzs, cost.goods),
 'carrier',coalesce(m.carrier_tzs,r.carrier_tzs),'rate',coalesce(m.rate_bps,r.commission_bps),
 'fee',coalesce(m.commission_tzs, round(cost.goods*r.commission_bps/10000)),
 'approved_at',m.approved_at) else '{}'::jsonb end
 from public.dm_market_requests r join public.dm_products p on p.id=r.product_id
 left join public.dm_payment_reports m on m.request_id=r.id
 left join lateral (select sum(round(a.price*a.quantity)) as goods from public.dm_request_allocations a where a.request_id=r.id) cost on true
 where auth.uid() is not null and (
   (private.dm_admin() and m.request_id is not null)
   or (r.buyer_id=auth.uid() and (r.status='reserved' or m.request_id is not null))
   or (m.approved_at is not null and (
    r.carrier_id=auth.uid() or exists(select 1 from public.dm_request_allocations a where a.request_id=r.id and a.seller_id=auth.uid())))
 )
 order by r.created_at desc
$$;
revoke all on function public.dm_report_payment(uuid,text),public.dm_approve_payment(uuid),public.dm_payment_board()
 from public,anon,authenticated;
grant execute on function public.dm_report_payment(uuid,text),public.dm_approve_payment(uuid),public.dm_payment_board()
 to authenticated;

create or replace function private.dm_check_collection_payment()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
  if old.status='reserved' and new.status='collected' and not exists(
    select 1 from public.dm_payment_reports where request_id=new.id and approved_at is not null
  ) then raise exception 'Subiri admin aidhinishe malipo kabla ya kuchukua mzigo.'; end if;
  if new.status='cancelled' and old.status='reserved' and exists(
    select 1 from public.dm_payment_reports where request_id=new.id
  ) then raise exception 'Malipo tayari yamewasilishwa. Wasiliana na kampuni ili ishughulikie oda.'; end if;
  return new;
end;
$$;
revoke all on function private.dm_check_collection_payment() from public;
drop trigger if exists dm_check_collection_payment on public.dm_market_requests;
create trigger dm_check_collection_payment before update of status on public.dm_market_requests
for each row execute function private.dm_check_collection_payment();

commit;
