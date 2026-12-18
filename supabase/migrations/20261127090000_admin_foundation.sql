begin;
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

create type public.dm_role as enum ('admin','seller','buyer','agent','carrier','warehouse','inspector');
create type public.dm_review as enum ('pending','approved','returned','suspended');
create type public.dm_category as enum ('crops','livestock','fish');

create table public.dm_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (length(btrim(display_name)) between 1 and 100),
  created_at timestamptz not null default now()
);
create table public.dm_memberships (
  user_id uuid not null references public.dm_profiles(id) on delete cascade,
  role public.dm_role not null,
  state public.dm_review not null default 'pending',
  primary key (user_id, role)
);
create table public.dm_regions (
  id text primary key,
  name text not null unique
);
create table public.dm_districts (
  id text primary key,
  region_id text not null references public.dm_regions(id),
  name text not null,
  unique(region_id,name)
);
create table public.dm_councils (
  id text primary key,
  district_id text not null references public.dm_districts(id),
  name text not null,
  unique(district_id,name)
);
create table public.dm_wards (
  id text primary key,
  council_id text not null references public.dm_councils(id),
  name text not null
);
create index on public.dm_wards(council_id,name);

create table public.dm_products (
  id bigint generated always as identity primary key,
  name text not null check (length(btrim(name)) between 1 and 80),
  category public.dm_category not null,
  enabled boolean not null default true
);
create unique index on public.dm_products(category,lower(btrim(name)));

create table public.dm_listings (
  id bigint generated always as identity primary key,
  seller_id uuid not null references public.dm_profiles(id),
  product_id bigint not null references public.dm_products(id),
  ward_id text not null references public.dm_wards(id),
  village text check (length(village)<=100),
  quantity_kg numeric(12,3) not null check (quantity_kg>0),
  asking_tzs_per_kg bigint not null check (asking_tzs_per_kg>0),
  state public.dm_review not null default 'pending',
  review_reason text,
  created_at timestamptz not null default now()
);
create index on public.dm_listings(state,created_at desc);
create index on public.dm_listings(seller_id);

create table public.dm_audit (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users(id) on delete set null,
  entity text not null,
  entity_id text not null,
  previous_state public.dm_review not null,
  new_state public.dm_review not null,
  reason text,
  recorded_at timestamptz not null default now()
);

create function private.dm_admin() returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(auth.jwt()->>'aal'='aal2',false)
     and exists (select 1 from public.dm_memberships
       where user_id=auth.uid() and role='admin' and state='approved');
$$;
revoke all on function private.dm_admin() from public, anon, authenticated;
grant execute on function private.dm_admin() to authenticated;

alter table public.dm_profiles enable row level security;
alter table public.dm_memberships enable row level security;
alter table public.dm_regions enable row level security;
alter table public.dm_districts enable row level security;
alter table public.dm_councils enable row level security;
alter table public.dm_wards enable row level security;
alter table public.dm_products enable row level security;
alter table public.dm_listings enable row level security;
alter table public.dm_audit enable row level security;

revoke all on public.dm_profiles,public.dm_memberships,public.dm_regions,public.dm_districts,
  public.dm_councils,public.dm_wards,public.dm_products,public.dm_listings,public.dm_audit
from public,anon,authenticated;
grant select on public.dm_regions,public.dm_districts,public.dm_councils,public.dm_wards,public.dm_products
to anon,authenticated;
grant select on public.dm_profiles,public.dm_memberships,public.dm_listings,public.dm_audit to authenticated;
create policy dm_profiles_read on public.dm_profiles for select to authenticated
  using(id=(select auth.uid()) or (select private.dm_admin()));
create policy dm_memberships_read on public.dm_memberships for select to authenticated
  using(user_id=(select auth.uid()) or (select private.dm_admin()));
create policy dm_regions_read on public.dm_regions for select to anon,authenticated using(true);
create policy dm_districts_read on public.dm_districts for select to anon,authenticated using(true);
create policy dm_councils_read on public.dm_councils for select to anon,authenticated using(true);
create policy dm_wards_read on public.dm_wards for select to anon,authenticated using(true);
create policy dm_products_public on public.dm_products for select to anon,authenticated using(enabled);
create policy dm_products_admin on public.dm_products for select to authenticated using((select private.dm_admin()));
create policy dm_listings_read on public.dm_listings for select to authenticated
  using(seller_id=(select auth.uid()) or (select private.dm_admin()));
create policy dm_audit_read on public.dm_audit for select to authenticated using((select private.dm_admin()));

create function public.dm_register(p_name text, p_role public.dm_role) returns void
language plpgsql security definer set search_path = ''
as $$
declare uid uuid := auth.uid();
begin
  if uid is null or p_role is null or p_role='admin' then
    raise exception 'Jukumu haliruhusiwi' using errcode='42501';
  end if;
  insert into public.dm_profiles(id,display_name) values(uid,btrim(p_name)) on conflict(id) do nothing;
  insert into public.dm_memberships(user_id,role) values(uid,p_role) on conflict do nothing;
end;
$$;

create function public.dm_submit_listing(p_product bigint,p_ward text,p_village text,p_quantity numeric,p_price bigint)
returns bigint language plpgsql security definer set search_path = ''
as $$
declare listing_id bigint;
begin
  if not exists(select 1 from public.dm_memberships where user_id=auth.uid() and role='seller' and state='approved') then
    raise exception 'Akaunti ya muuzaji isiyoidhinishwa' using errcode='42501';
  end if;
  if not exists(select 1 from public.dm_products where id=p_product and enabled) then
    raise exception 'Bidhaa haipatikani';
  end if;
  insert into public.dm_listings(seller_id,product_id,ward_id,village,quantity_kg,asking_tzs_per_kg)
  values(auth.uid(),p_product,p_ward,nullif(btrim(p_village),''),p_quantity,p_price)
  returning id into listing_id;
  return listing_id;
end;
$$;

create function public.dm_review_item(p_entity text,p_id text,p_role public.dm_role,
  p_expected public.dm_review,p_next public.dm_review,p_reason text default null)
returns void language plpgsql security definer set search_path = ''
as $$
declare prior public.dm_review;
declare reason text := nullif(btrim(p_reason),'');
begin
  if not private.dm_admin() then
    raise exception 'Admin mwenye MFA anahitajika' using errcode='42501';
  end if;
  if p_next is null or p_next='pending'
     or (p_next<>'approved' and reason is null) or length(reason)>300 then
    raise exception 'Chagua uamuzi na weka sababu inapohitajika';
  end if;
  if p_entity='listing' then
    select state into prior from public.dm_listings where id=p_id::bigint for update;
  elsif p_entity='membership' and p_role<>'admin' then
    select state into prior from public.dm_memberships where user_id=p_id::uuid and role=p_role for update;
  else
    raise exception 'Aina ya uhakiki hairuhusiwi' using errcode='42501';
  end if;
  if prior is null or prior is distinct from p_expected or prior=p_next then
    raise exception 'Rekodi imebadilika. Fungua upya kabla ya kufanya uamuzi' using errcode='40001';
  end if;
  if p_entity='listing' then
    update public.dm_listings set state=p_next,review_reason=reason where id=p_id::bigint;
  else
    update public.dm_memberships set state=p_next where user_id=p_id::uuid and role=p_role;
  end if;
  insert into public.dm_audit(actor_id,entity,entity_id,previous_state,new_state,reason)
  values(auth.uid(),p_entity,case when p_entity='membership' then p_id||':'||p_role::text else p_id end,prior,p_next,reason);
end;
$$;

create function public.dm_market(p_limit integer default 30,p_after bigint default null)
returns table(id bigint,product text,category public.dm_category,region text,
              quantity_kg numeric,asking_tzs_per_kg bigint)
language sql stable security definer set search_path = ''
as $$
  select l.id,p.name,p.category,r.name,l.quantity_kg,l.asking_tzs_per_kg
  from public.dm_listings l join public.dm_products p on p.id=l.product_id
  join public.dm_wards w on w.id=l.ward_id join public.dm_councils c on c.id=w.council_id
  join public.dm_districts d on d.id=c.district_id join public.dm_regions r on r.id=d.region_id
  join public.dm_memberships m on m.user_id=l.seller_id and m.role='seller' and m.state='approved'
  where l.state='approved' and p.enabled and (p_after is null or l.id<p_after)
  order by l.id desc limit least(greatest(coalesce(p_limit,30),1),100);
$$;

revoke all on function public.dm_register(text,public.dm_role),
  public.dm_submit_listing(bigint,text,text,numeric,bigint),
  public.dm_review_item(text,text,public.dm_role,public.dm_review,public.dm_review,text),
  public.dm_market(integer,bigint) from public,anon,authenticated;
grant execute on function public.dm_register(text,public.dm_role),
  public.dm_submit_listing(bigint,text,text,numeric,bigint),
  public.dm_review_item(text,text,public.dm_role,public.dm_review,public.dm_review,text)
to authenticated;
grant execute on function public.dm_market(integer,bigint) to anon,authenticated;

insert into public.dm_products(name,category) values
 ('Mahindi','crops'),('Maharage','crops'),('Mpunga','crops');
commit;
