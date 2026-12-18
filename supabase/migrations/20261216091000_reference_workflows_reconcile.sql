begin;

-- Reconciliation migration: adds reference request/allocation/company-message/finance-pilot workflows
-- compatible with existing foundation + marketplace_upgrade migrations.
-- Safe to run after 20261216090000_marketplace_upgrade.sql.
-- Does NOT drop redesigned tables (dm_buyer_requests/dm_orders/dm_messages); keeps them for future use.

alter table public.dm_listings add column if not exists expires_on date;
alter table public.dm_listings add column if not exists market_notes text;
alter table public.dm_listings add column if not exists reserved_kg numeric(12,3) not null default 0;
alter table public.dm_listings add column if not exists collected_kg numeric(12,3) not null default 0;
alter table public.dm_listings add column if not exists submission_key uuid;
do $$ begin
  alter table public.dm_listings add constraint dm_stock_partition check (reserved_kg>=0 and collected_kg>=0 and reserved_kg+collected_kg<=quantity_kg);
exception when duplicate_object then null; end $$;
create unique index if not exists dm_listing_submission_key on public.dm_listings(seller_id,submission_key);
do $$ begin
  alter table public.dm_listings add constraint dm_listings_market_notes_len check(length(market_notes)<=300);
exception when duplicate_object then null; end $$;

create table if not exists public.dm_market_requests (
 id uuid primary key default gen_random_uuid(),
 buyer_id uuid not null references public.dm_profiles(id),
 product_id bigint not null references public.dm_products(id),
 ward_id text not null references public.dm_wards(id),
 village text check(length(village)<=100),
 quantity numeric(12,3) not null check(quantity>0),
 needed_on date not null,
 notes text check(length(notes)<=300),
 target_price bigint check(target_price>0),
 request_key uuid not null,
 unique(buyer_id,request_key),
 offer_version uuid not null default gen_random_uuid(),
 status text not null default 'pending' check(status in ('pending','offered','reserved','collected','delivered','received','disputed','cancelled')),
 carrier_id uuid references public.dm_profiles(id),
 carrier_tzs bigint not null default 0 check(carrier_tzs>=0),
 commission_bps integer not null default 0 check(commission_bps between 0 and 10000),
 issue text,
 created_at timestamptz not null default now()
);
create table if not exists public.dm_request_allocations (
 request_id uuid not null references public.dm_market_requests(id),
 listing_id bigint not null references public.dm_listings(id),
 seller_id uuid not null references public.dm_profiles(id),
 quantity numeric(12,3) not null check(quantity>0),
 price bigint not null check(price>0),
 seller_confirmed boolean not null default false,
 primary key(request_id,listing_id)
);
create table if not exists public.dm_request_events (
 id bigint generated always as identity primary key,
 request_id uuid not null references public.dm_market_requests(id),
 actor uuid not null,
 action text not null,
 created_at timestamptz not null default now()
);
create index if not exists dm_market_requests_buyer_idx on public.dm_market_requests(buyer_id,created_at desc);
create index if not exists dm_request_allocations_seller_idx on public.dm_request_allocations(seller_id,request_id);
alter table public.dm_market_requests enable row level security;
alter table public.dm_request_allocations enable row level security;
alter table public.dm_request_events enable row level security;
revoke all on public.dm_market_requests,public.dm_request_allocations,public.dm_request_events from public,anon,authenticated;

create or replace function private.dm_has_approved(p_role public.dm_role) returns boolean
language sql stable security definer set search_path=''
as $$select exists(select 1 from public.dm_memberships where user_id=auth.uid() and role=p_role and state='approved')$$;
revoke all on function private.dm_has_approved(public.dm_role) from public,anon,authenticated;
grant execute on function private.dm_has_approved(public.dm_role) to authenticated;

create or replace function public.dm_submit_market_record(p_record jsonb,p_kind text,p_key uuid) returns text
language plpgsql security definer set search_path=''
as $$
declare product bigint; ward text; amount numeric; deadline date; ident text; village_name text;
begin
 if not ((p_kind='uza' and private.dm_has_approved('seller')) or (p_kind='nunua' and private.dm_has_approved('buyer'))) then
  raise exception 'Akaunti ya jukumu hili inahitaji kuidhinishwa.';
 end if;
 if p_record->>'unit' is distinct from 'kg' then raise exception 'Oda za hatua hii zinatumia kilo.'; end if;
 amount:=(p_record->>'quantity')::numeric;
 deadline:=coalesce(nullif(p_record->>'date','')::date,current_date+7);
 if amount is null or amount<=0 or round(amount,3)<>amount or deadline<current_date then
  raise exception 'Kiasi au tarehe haikubaliki.';
 end if;
 select id into strict product from public.dm_products
 where enabled and category::text=p_record->>'category' and lower(btrim(name))=lower(btrim(p_record->>'name'));
 select w.id into strict ward from public.dm_wards w join public.dm_councils c on c.id=w.council_id
 join public.dm_districts d on d.id=c.district_id join public.dm_regions r on r.id=d.region_id
 where w.name=p_record->>'ward' and c.name=p_record->>'council' and d.name=p_record->>'district' and r.name=p_record->>'region';
 village_name:=nullif(btrim(p_record->>'village'),'');
 if p_kind='uza' then
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text||p_key::text,0));
  select id::text into ident from public.dm_listings where seller_id=auth.uid() and submission_key=p_key;
  if ident is null then
   insert into public.dm_listings(seller_id,product_id,ward_id,village,quantity_kg,asking_tzs_per_kg,expires_on,submission_key,market_notes)
   values(auth.uid(),product,ward,village_name,amount,(p_record->>'price')::bigint,deadline,p_key,nullif(btrim(p_record->>'notes'),'')) returning id::text into ident;
  end if;
 else
  insert into public.dm_market_requests(buyer_id,product_id,ward_id,village,quantity,needed_on,notes,request_key,target_price)
  values(auth.uid(),product,ward,village_name,amount,deadline,nullif(btrim(p_record->>'notes'),''),p_key,nullif(p_record->>'price','')::bigint)
  on conflict(buyer_id,request_key) do nothing returning id::text into ident;
  if ident is null then select id::text into ident from public.dm_market_requests where buyer_id=auth.uid() and request_key=p_key; end if;
 end if;
 return ident;
end;
$$;
revoke all on function public.dm_submit_market_record(jsonb,text,uuid) from public,anon,authenticated;
grant execute on function public.dm_submit_market_record(jsonb,text,uuid) to authenticated;

create or replace function public.dm_request_offer(p_id uuid,p_lines jsonb,p_carrier uuid,p_carrier_tzs bigint,p_commission integer)
returns void language plpgsql security definer set search_path=''
as $$
declare r public.dm_market_requests%rowtype; l record; total numeric:=0; line_count int:=0;
begin
 if not private.dm_admin() then raise exception 'Admin mwenye MFA anahitajika.'; end if;
 select * into strict r from public.dm_market_requests where id=p_id for update;
 if r.status not in ('pending','offered') or r.needed_on<current_date then raise exception 'Ombi hili haliwezi kupangiwa ofa.'; end if;
 if p_carrier_tzs is null or p_carrier_tzs<0 or p_commission is null or p_commission not between 0 and 10000
    or p_carrier=r.buyer_id or not exists(select 1 from public.dm_memberships where user_id=p_carrier and role='carrier' and state='approved')
 then raise exception 'Chagua msafirishaji aliyeidhinishwa, gharama na kamisheni halali.'; end if;
 if jsonb_typeof(p_lines) is distinct from 'array' or jsonb_array_length(p_lines) not between 1 and 100 then raise exception 'Weka mgawanyo halali.'; end if;
 delete from public.dm_request_allocations where request_id=p_id;
 for l in
  select x.quantity,x.price,d.* from jsonb_to_recordset(p_lines) x(listing_id bigint,quantity numeric,price bigint)
  join public.dm_listings d on d.id=x.listing_id order by d.id
 loop
  if l.product_id<>r.product_id or l.state<>'approved' or coalesce(l.expires_on,'infinity'::date)<current_date
     or l.seller_id in (r.buyer_id,p_carrier) or not exists(select 1 from public.dm_memberships where user_id=l.seller_id and role='seller' and state='approved')
     or l.quantity is null or l.quantity<=0 or round(l.quantity,3)<>l.quantity or l.quantity>l.quantity_kg-l.reserved_kg-l.collected_kg
     or l.price is null or l.price<=0 then raise exception 'Kuna tangazo, kiasi au bei isiyokubalika.'; end if;
  insert into public.dm_request_allocations(request_id,listing_id,seller_id,quantity,price)
  values(p_id,l.id,l.seller_id,l.quantity,l.price);
  total:=total+l.quantity;
  line_count:=line_count+1;
 end loop;
 if total<>r.quantity or line_count<>jsonb_array_length(p_lines) then raise exception 'Jumla ya mgawanyo ilingane na kilo zilizoombwa.'; end if;
 update public.dm_market_requests set status='offered',offer_version=gen_random_uuid(),carrier_id=p_carrier,carrier_tzs=p_carrier_tzs,commission_bps=p_commission where id=p_id;
 insert into public.dm_request_events(request_id,actor,action) values(p_id,auth.uid(),'offered');
end;
$$;
revoke all on function public.dm_request_offer(uuid,jsonb,uuid,bigint,integer) from public,anon,authenticated;
grant execute on function public.dm_request_offer(uuid,jsonb,uuid,bigint,integer) to authenticated;

create or replace function public.dm_request_step(p_id uuid,p_action text,p_issue text default null)
returns void language plpgsql security definer set search_path=''
as $$
declare r public.dm_market_requests%rowtype; a record; next_state text;
 uid uuid:=auth.uid(); admin boolean:=private.dm_admin();
begin
 if uid is null then raise exception 'Ingia kwanza.'; end if;
 select * into strict r from public.dm_market_requests where id=p_id and
 (admin or buyer_id=uid or carrier_id=uid or exists(select 1 from public.dm_request_allocations where request_id=p_id and seller_id=uid)) for update;
 if p_action='confirm_stock' and r.status='offered' and private.dm_has_approved('seller') then
  update public.dm_request_allocations alloc set seller_confirmed=true
  from public.dm_listings l where alloc.request_id=p_id and alloc.seller_id=uid and l.id=alloc.listing_id
   and l.state='approved' and coalesce(l.expires_on,'infinity'::date)>=current_date
   and l.quantity_kg-l.reserved_kg-l.collected_kg>=alloc.quantity and not alloc.seller_confirmed;
  if not found then raise exception 'Hakuna mgawanyo unaoweza kuthibitishwa.'; end if;
 elsif p_action='accept' and r.status='offered' and uid=r.buyer_id and private.dm_has_approved('buyer') and r.needed_on>=current_date then
  if p_issue is distinct from r.offer_version::text then raise exception 'Ofa imebadilika. Fungua upya.'; end if;
  if exists(select 1 from public.dm_request_allocations where request_id=p_id and not seller_confirmed) then raise exception 'Subiri wauzaji wote wathibitishe stock.'; end if;
  for a in select * from public.dm_request_allocations where request_id=p_id order by listing_id loop
   update public.dm_listings set reserved_kg=reserved_kg+a.quantity where id=a.listing_id and state='approved'
    and coalesce(expires_on,'infinity'::date)>=current_date and quantity_kg-reserved_kg-collected_kg>=a.quantity
    and exists(select 1 from public.dm_memberships where user_id=a.seller_id and role='seller' and state='approved');
   if not found then raise exception 'Stock imebadilika. Admin apange upya ofa.'; end if;
  end loop;
  next_state:='reserved';
 elsif p_action='cancel' and (admin or uid=r.buyer_id) and r.status in ('pending','offered','reserved') then
  if r.status='reserved' then
   for a in select * from public.dm_request_allocations where request_id=p_id order by listing_id loop
    update public.dm_listings set reserved_kg=reserved_kg-a.quantity where id=a.listing_id;
   end loop;
  end if;
  next_state:='cancelled';
 elsif p_action='collect' and r.status='reserved' and uid=r.carrier_id and private.dm_has_approved('carrier') then
  for a in select * from public.dm_request_allocations where request_id=p_id order by listing_id loop
   update public.dm_listings set reserved_kg=reserved_kg-a.quantity,collected_kg=collected_kg+a.quantity where id=a.listing_id;
  end loop;
  next_state:='collected';
 elsif p_action='deliver' and r.status='collected' and uid=r.carrier_id and private.dm_has_approved('carrier') then
  next_state:='delivered';
 elsif p_action in ('receive','dispute') and r.status='delivered' and uid=r.buyer_id and private.dm_has_approved('buyer') then
  if p_action='dispute' then
   if nullif(btrim(p_issue),'') is null or length(p_issue)>300 then raise exception 'Andika tatizo kwa ufupi.'; end if;
   update public.dm_market_requests set issue=btrim(p_issue) where id=p_id;
  end if;
  next_state:=case when p_action='receive' then 'received' else 'disputed' end;
 else raise exception 'Hatua hii hairuhusiwi.';
 end if;
 if next_state is not null then update public.dm_market_requests set status=next_state where id=p_id; end if;
 insert into public.dm_request_events(request_id,actor,action) values(p_id,uid,p_action);
end;
$$;
revoke all on function public.dm_request_step(uuid,text,text) from public,anon,authenticated;
grant execute on function public.dm_request_step(uuid,text,text) to authenticated;

create or replace function public.dm_request_matches(p_id uuid)
returns table(id bigint,seller text,region text,available numeric,price bigint)
language sql stable security definer set search_path=''
as $$
 select l.id,s.display_name,g.name,l.quantity_kg-l.reserved_kg-l.collected_kg,l.asking_tzs_per_kg
 from public.dm_market_requests r join public.dm_listings l on l.product_id=r.product_id
 join public.dm_profiles s on s.id=l.seller_id
 join public.dm_wards w on w.id=l.ward_id join public.dm_councils c on c.id=w.council_id
 join public.dm_districts d on d.id=c.district_id join public.dm_regions g on g.id=d.region_id
 join public.dm_memberships m on m.user_id=l.seller_id and m.role='seller' and m.state='approved'
 where private.dm_admin() and r.id=p_id and l.state='approved'
   and coalesce(l.expires_on,'infinity'::date)>=current_date and l.quantity_kg-l.reserved_kg-l.collected_kg>0
   and l.seller_id<>r.buyer_id and l.seller_id<>coalesce(r.carrier_id,'00000000-0000-0000-0000-000000000000')
 order by l.asking_tzs_per_kg,l.id desc limit 100
$$;
revoke all on function public.dm_request_matches(uuid) from public,anon,authenticated;
grant execute on function public.dm_request_matches(uuid) to authenticated;

create or replace function public.dm_request_board()
returns setof jsonb language sql stable security definer set search_path=''
as $$
 select jsonb_build_object('id',r.id,'status',r.status,'product',p.name,'quantity',r.quantity,
 'needed_on',r.needed_on,'region',g.name,'version',r.offer_version,
 'role',case when private.dm_admin() then 'admin' when r.buyer_id=auth.uid() then 'buyer' when r.carrier_id=auth.uid() then 'carrier' else 'seller' end)
 || case when private.dm_admin() or r.buyer_id=auth.uid() then jsonb_build_object(
 'goods_tzs',coalesce((select sum(round(a.quantity*a.price)) from public.dm_request_allocations a where a.request_id=r.id),0),
 'all_confirmed',r.status='offered' and exists(select 1 from public.dm_request_allocations a where a.request_id=r.id)
   and not exists(select 1 from public.dm_request_allocations a where a.request_id=r.id and not a.seller_confirmed),
 'issue',r.issue,'target_price',r.target_price) else '{}'::jsonb end
 || case when private.dm_admin() or auth.uid() in (r.buyer_id,r.carrier_id) then jsonb_build_object('carrier_tzs',r.carrier_tzs) else '{}'::jsonb end
 || case when private.dm_admin() or r.carrier_id=auth.uid() then jsonb_build_object('destination',concat_ws(' · ',g.name,d.name,w.name,r.village)) else '{}'::jsonb end
 || case when private.dm_admin() then jsonb_build_object('buyer',b.display_name,'commission_bps',r.commission_bps,'notes',r.notes,
 'history',coalesce((select jsonb_agg(jsonb_build_object('action',h.action,'at',h.created_at) order by h.id)
 from public.dm_request_events h where h.request_id=r.id),'[]'::jsonb)) else '{}'::jsonb end
 || jsonb_build_object('lines',coalesce((select jsonb_agg(jsonb_build_object(
  'quantity',a.quantity,'price',a.price,'confirmed',a.seller_confirmed)
  || case when private.dm_admin() then jsonb_build_object('listing_id',a.listing_id,'seller',sp.display_name)
          when a.seller_id=auth.uid() then jsonb_build_object('listing_id',a.listing_id,'commission_bps',r.commission_bps)
          else jsonb_build_object('seller_label','Muuzaji '||case when alias_code.position<=26 then chr(64+alias_code.position) else alias_code.position::text end) end order by a.listing_id)
  from public.dm_request_allocations a join public.dm_profiles sp on sp.id=a.seller_id
  join lateral (
   select (count(distinct prior.seller_id)+1)::int as position
   from public.dm_request_allocations prior
   where prior.request_id=a.request_id and prior.seller_id<a.seller_id
  ) alias_code on true
  where a.request_id=r.id and (private.dm_admin() or r.buyer_id=auth.uid() or a.seller_id=auth.uid())), '[]'::jsonb))
 from public.dm_market_requests r join public.dm_products p on p.id=r.product_id
 join public.dm_profiles b on b.id=r.buyer_id
 join public.dm_wards w on w.id=r.ward_id join public.dm_councils c on c.id=w.council_id
 join public.dm_districts d on d.id=c.district_id join public.dm_regions g on g.id=d.region_id
 where auth.uid() is not null and (private.dm_admin() or r.buyer_id=auth.uid()
   or (r.carrier_id=auth.uid() and r.status in ('reserved','collected','delivered','received','disputed'))
   or exists(select 1 from public.dm_request_allocations a where a.request_id=r.id and a.seller_id=auth.uid()))
 order by r.created_at desc,r.id desc limit 100
$$;
revoke all on function public.dm_request_board() from public,anon,authenticated;
grant execute on function public.dm_request_board() to authenticated;

create table if not exists private.dm_company_messages (
 id bigint generated always as identity primary key,
 request_id uuid not null references public.dm_market_requests(id),
 participant_id uuid not null references public.dm_profiles(id),
 sender_id uuid not null references public.dm_profiles(id),
 from_company boolean not null,
 body text not null check(length(btrim(body)) between 1 and 1000),
 sent_at timestamptz not null default now()
);
create index if not exists dm_company_messages_req_idx on private.dm_company_messages(request_id,participant_id,id);
revoke all on private.dm_company_messages from public,anon,authenticated;

create or replace function private.dm_request_participants(p_request uuid)
returns table(id uuid,role text)
language sql stable security definer set search_path=''
as $$
 select buyer_id,'buyer' from public.dm_market_requests where id=p_request
 union
 select carrier_id,'carrier' from public.dm_market_requests
 where id=p_request and carrier_id is not null
  and status in ('reserved','collected','delivered','received','disputed')
 union
 select seller_id,'seller' from public.dm_request_allocations where request_id=p_request
$$;
revoke all on function private.dm_request_participants(uuid) from public,anon,authenticated;

create or replace function public.dm_company_threads(p_request uuid)
returns setof jsonb language plpgsql security definer set search_path=''
as $$
declare uid uuid:=auth.uid(); company boolean:=private.dm_admin();
begin
 if uid is null then raise exception 'Ingia kwanza.'; end if;
 if not company and not exists(select 1 from private.dm_request_participants(p_request) where id=uid) then
  raise exception 'Huruhusiwi kuona mawasiliano ya ombi hili.' using errcode='42501';
 end if;
 return query
 select jsonb_build_object(
 'participant',case when company then t.id else null end,
 'name',case when company then p.display_name else 'DarajaMavuno' end,
 'role',t.role,
 'messages',coalesce((
   select jsonb_agg(jsonb_build_object('company',m.from_company,'body',m.body,'at',m.sent_at) order by m.id)
   from (select * from private.dm_company_messages
    where request_id=p_request and participant_id=t.id order by id desc limit 100) m
 ),'[]'::jsonb))
 from private.dm_request_participants(p_request) t join public.dm_profiles p on p.id=t.id
 where company or t.id=uid
 order by t.role,t.id;
end;
$$;
create or replace function public.dm_company_send(p_request uuid,p_body text,p_participant uuid default null)
returns void language plpgsql security definer set search_path=''
as $$
declare uid uuid:=auth.uid(); company boolean:=private.dm_admin(); recipient uuid;
begin
 if uid is null then raise exception 'Ingia kwanza.'; end if;
 recipient:=case when company then p_participant else uid end;
 perform 1 from public.dm_market_requests where id=p_request for update;
 if not found or not exists(select 1 from private.dm_request_participants(p_request) where id=recipient)
   or (not company and p_participant is not null) then
  raise exception 'Huruhusiwi kutuma ujumbe kwenye mazungumzo haya.' using errcode='42501';
 end if;
 if p_body is null or length(btrim(p_body)) not between 1 and 1000 then raise exception 'Andika ujumbe wenye herufi 1 hadi 1,000.'; end if;
 if exists(select 1 from private.dm_company_messages
           where request_id=p_request and sender_id=uid and sent_at>clock_timestamp()-interval '2 seconds') then
  raise exception 'Subiri sekunde chache kabla ya kutuma ujumbe mwingine.';
 end if;
 insert into private.dm_company_messages(request_id,participant_id,sender_id,from_company,body)
 values(p_request,recipient,uid,company,btrim(p_body));
end;
$$;
revoke all on function public.dm_company_threads(uuid),public.dm_company_send(uuid,text,uuid) from public,anon,authenticated;
grant execute on function public.dm_company_threads(uuid),public.dm_company_send(uuid,text,uuid) to authenticated;
commit;
