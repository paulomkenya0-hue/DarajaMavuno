begin;

alter table public.dm_profiles
  add column if not exists phone text,
  add column if not exists region text,
  add column if not exists district text,
  add column if not exists council text,
  add column if not exists ward text,
  add column if not exists village text;

-- Save the profile and pending membership in the Auth signup transaction.
create or replace function private.dm_save_registration_location()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  details jsonb := new.raw_user_meta_data;
  area jsonb := details->'registration_location';
  requested_role text := details->>'requested_role';
  account_name text := btrim(details->>'display_name');
  village_name text := btrim(area->>'village');
begin
  if area is null then
    return new;
  end if;

  if requested_role is null or requested_role not in ('seller','buyer','carrier')
    or account_name is null or length(account_name) not between 1 and 100
    or village_name is null or length(village_name) not between 1 and 100 then
    raise exception 'Taarifa za usajili si sahihi';
  end if;

  if not exists (
    select 1 from public.dm_wards w
    join public.dm_councils c on c.id = w.council_id
    join public.dm_districts d on d.id = c.district_id
    join public.dm_regions r on r.id = d.region_id
    where r.name = area->>'region' and d.name = area->>'district'
      and c.name = area->>'council' and w.name = area->>'ward'
  ) then
    raise exception 'Mkoa, wilaya, halmashauri au kata haipo';
  end if;

  insert into public.dm_profiles (id, display_name, phone, region, district, council, ward, village)
  values (new.id, account_name, nullif(left(btrim(details->>'phone'), 30), ''),
    area->>'region', area->>'district', area->>'council', area->>'ward', village_name);

  insert into public.dm_memberships (user_id, role, state)
  values (new.id, requested_role::public.dm_role, 'pending');

  return new;
end;
$$;

revoke all on function private.dm_save_registration_location() from public;
drop trigger if exists dm_save_registration_location on auth.users;
create trigger dm_save_registration_location
after insert on auth.users
for each row execute function private.dm_save_registration_location();

commit;
