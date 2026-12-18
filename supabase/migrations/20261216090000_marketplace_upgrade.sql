begin;

-- Extend roles safely
alter type public.dm_role add value if not exists 'company_admin';

-- Profile/location/contact extensions (backward compatible)
alter table public.dm_profiles
  add column if not exists phone text,
  add column if not exists region text,
  add column if not exists district text,
  add column if not exists ward text,
  add column if not exists village text,
  add column if not exists id_number text,
  add column if not exists business_name text,
  add column if not exists avatar_path text,
  add column if not exists is_verified boolean not null default false;

-- Expand product category enum for display needs (safe)
alter type public.dm_category add value if not exists 'meat';
commit;

begin;

-- Add more products (safe by unique index)
insert into public.dm_products(name,category) values
 ('Mchele','crops'),('Karanga','crops'),('Soya','crops'),
 ('Ng''ombe','livestock'),('Mbuzi','livestock'),('Nguruwe','livestock'),('Kuku','livestock'),
 ('Tilapia','fish'),('Kambale','fish'),
 ('Nyama ya ng''ombe','meat'),('Nyama ya mbuzi','meat'),('Nyama ya kuku','meat'),('Nyama ya nguruwe','meat')
on conflict do nothing;

-- Business settings
create table if not exists public.dm_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
insert into public.dm_settings(key,value) values
 ('commission', jsonb_build_object('rate_percent', 5)),
 ('platform', jsonb_build_object('name','DarajaMavuno','payments_mode','sandbox'))
on conflict (key) do nothing;

-- Buyer requests
create table if not exists public.dm_buyer_requests (
  id bigint generated always as identity primary key,
  buyer_id uuid references public.dm_profiles(id) on delete set null,
  product_name text not null,
  category text,
  quantity numeric(12,3) not null check (quantity>0),
  unit text not null default 'kg',
  preferred_price bigint check (preferred_price is null or preferred_price>=0),
  region_name text,
  district_name text,
  delivery_notes text,
  needed_by date,
  status text not null default 'open' check (status in ('open','matching','fulfilled','cancelled')),
  created_at timestamptz not null default now()
);
create index if not exists dm_buyer_requests_status_idx on public.dm_buyer_requests(status, created_at desc);

-- Orders (minimal compatible model)
create table if not exists public.dm_orders (
  id bigint generated always as identity primary key,
  code text unique,
  buyer_id uuid references public.dm_profiles(id) on delete set null,
  status text not null default 'pending' check (status in ('pending','approved','allocated','paid','in_transit','delivered','completed','cancelled')),
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid','pending','paid','refunded')),
  total_tzs bigint not null default 0 check (total_tzs>=0),
  commission_tzs bigint not null default 0 check (commission_tzs>=0),
  transport_tzs bigint not null default 0 check (transport_tzs>=0),
  delivery_region text,
  delivery_district text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists dm_orders_status_idx on public.dm_orders(status, created_at desc);

create table if not exists public.dm_order_items (
  id bigint generated always as identity primary key,
  order_id bigint not null references public.dm_orders(id) on delete cascade,
  listing_id bigint references public.dm_listings(id) on delete set null,
  seller_id uuid references public.dm_profiles(id) on delete set null,
  product_name text not null,
  quantity numeric(12,3) not null check (quantity>0),
  unit text not null default 'kg',
  price_tzs bigint not null check (price_tzs>=0),
  line_total_tzs bigint generated always as ((quantity * price_tzs)::bigint) stored
);
create index if not exists dm_order_items_order_idx on public.dm_order_items(order_id);

-- Transport assignments
create table if not exists public.dm_transport_assignments (
  id bigint generated always as identity primary key,
  order_id bigint references public.dm_orders(id) on delete cascade,
  carrier_id uuid references public.dm_profiles(id) on delete set null,
  vehicle_type text,
  vehicle_plate text,
  quote_tzs bigint check (quote_tzs is null or quote_tzs>=0),
  status text not null default 'assigned' check (status in ('assigned','accepted','picked','in_transit','delivered','cancelled')),
  proof_note text,
  created_at timestamptz not null default now()
);

-- In-app messages (company mediated)
create table if not exists public.dm_messages (
  id bigint generated always as identity primary key,
  order_id bigint references public.dm_orders(id) on delete cascade,
  sender_id uuid references public.dm_profiles(id) on delete set null,
  sender_role text,
  body text not null check (length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists dm_messages_order_idx on public.dm_messages(order_id, created_at desc);

-- Notifications
create table if not exists public.dm_notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.dm_profiles(id) on delete cascade,
  title text not null,
  body text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists dm_notifications_user_idx on public.dm_notifications(user_id, created_at desc);

-- RLS
alter table public.dm_settings enable row level security;
alter table public.dm_buyer_requests enable row level security;
alter table public.dm_orders enable row level security;
alter table public.dm_order_items enable row level security;
alter table public.dm_transport_assignments enable row level security;
alter table public.dm_messages enable row level security;
alter table public.dm_notifications enable row level security;

grant select on public.dm_settings to anon, authenticated;
grant select, insert, update on public.dm_buyer_requests to authenticated;
grant select, insert, update on public.dm_orders to authenticated;
grant select, insert on public.dm_order_items to authenticated;
grant select, insert, update on public.dm_transport_assignments to authenticated;
grant select, insert on public.dm_messages to authenticated;
grant select, update on public.dm_notifications to authenticated;

-- helper: company staff
create or replace function private.dm_company_staff() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.dm_memberships
    where user_id = auth.uid()
      and state = 'approved'
      and role in ('admin','company_admin','agent')
  );
$$;
revoke all on function private.dm_company_staff() from public, anon, authenticated;
grant execute on function private.dm_company_staff() to authenticated;

-- settings policies
drop policy if exists dm_settings_read on public.dm_settings;
create policy dm_settings_read on public.dm_settings for select to anon, authenticated using (true);
drop policy if exists dm_settings_admin_write on public.dm_settings;
create policy dm_settings_admin_write on public.dm_settings for all to authenticated
  using ((select private.dm_admin())) with check ((select private.dm_admin()));

-- buyer requests
drop policy if exists dm_buyer_requests_read on public.dm_buyer_requests;
create policy dm_buyer_requests_read on public.dm_buyer_requests for select to authenticated
  using (status='open' or buyer_id=(select auth.uid()) or (select private.dm_company_staff()));
drop policy if exists dm_buyer_requests_insert on public.dm_buyer_requests;
create policy dm_buyer_requests_insert on public.dm_buyer_requests for insert to authenticated
  with check (buyer_id=(select auth.uid()) or (select private.dm_company_staff()));
drop policy if exists dm_buyer_requests_update on public.dm_buyer_requests;
create policy dm_buyer_requests_update on public.dm_buyer_requests for update to authenticated
  using (buyer_id=(select auth.uid()) or (select private.dm_company_staff()))
  with check (buyer_id=(select auth.uid()) or (select private.dm_company_staff()));

-- orders
drop policy if exists dm_orders_read on public.dm_orders;
create policy dm_orders_read on public.dm_orders for select to authenticated
  using (buyer_id=(select auth.uid()) or (select private.dm_company_staff()) or exists (
    select 1 from public.dm_order_items oi where oi.order_id = id and oi.seller_id=(select auth.uid())
  ));
drop policy if exists dm_orders_write on public.dm_orders;
create policy dm_orders_write on public.dm_orders for insert to authenticated
  with check (buyer_id=(select auth.uid()) or (select private.dm_company_staff()));
drop policy if exists dm_orders_update on public.dm_orders;
create policy dm_orders_update on public.dm_orders for update to authenticated
  using ((select private.dm_company_staff()) or buyer_id=(select auth.uid()))
  with check ((select private.dm_company_staff()) or buyer_id=(select auth.uid()));

-- order items
drop policy if exists dm_order_items_read on public.dm_order_items;
create policy dm_order_items_read on public.dm_order_items for select to authenticated
  using ((select private.dm_company_staff()) or seller_id=(select auth.uid()) or exists (
    select 1 from public.dm_orders o where o.id=order_id and o.buyer_id=(select auth.uid())
  ));
drop policy if exists dm_order_items_insert on public.dm_order_items;
create policy dm_order_items_insert on public.dm_order_items for insert to authenticated
  with check ((select private.dm_company_staff()) or exists (
    select 1 from public.dm_orders o where o.id=order_id and o.buyer_id=(select auth.uid())
  ));

-- transport
drop policy if exists dm_transport_read on public.dm_transport_assignments;
create policy dm_transport_read on public.dm_transport_assignments for select to authenticated
  using ((select private.dm_company_staff()) or carrier_id=(select auth.uid()) or exists (
    select 1 from public.dm_orders o where o.id=order_id and o.buyer_id=(select auth.uid())
  ) or exists (
    select 1 from public.dm_order_items oi where oi.order_id=order_id and oi.seller_id=(select auth.uid())
  ));
drop policy if exists dm_transport_write on public.dm_transport_assignments;
create policy dm_transport_write on public.dm_transport_assignments for insert to authenticated
  with check ((select private.dm_company_staff()));
drop policy if exists dm_transport_update on public.dm_transport_assignments;
create policy dm_transport_update on public.dm_transport_assignments for update to authenticated
  using ((select private.dm_company_staff()) or carrier_id=(select auth.uid()))
  with check ((select private.dm_company_staff()) or carrier_id=(select auth.uid()));

-- messages
drop policy if exists dm_messages_read on public.dm_messages;
create policy dm_messages_read on public.dm_messages for select to authenticated
  using ((select private.dm_company_staff()) or sender_id=(select auth.uid()) or exists (
    select 1 from public.dm_orders o where o.id=order_id and o.buyer_id=(select auth.uid())
  ) or exists (
    select 1 from public.dm_order_items oi where oi.order_id=order_id and oi.seller_id=(select auth.uid())
  ) or exists (
    select 1 from public.dm_transport_assignments ta where ta.order_id=order_id and ta.carrier_id=(select auth.uid())
  ));
drop policy if exists dm_messages_insert on public.dm_messages;
create policy dm_messages_insert on public.dm_messages for insert to authenticated
  with check (sender_id=(select auth.uid()));

-- notifications
drop policy if exists dm_notifications_read on public.dm_notifications;
create policy dm_notifications_read on public.dm_notifications for select to authenticated
  using (user_id=(select auth.uid()) or (select private.dm_company_staff()));
drop policy if exists dm_notifications_update on public.dm_notifications;
create policy dm_notifications_update on public.dm_notifications for update to authenticated
  using (user_id=(select auth.uid()) or (select private.dm_company_staff()))
  with check (user_id=(select auth.uid()) or (select private.dm_company_staff()));

commit;
