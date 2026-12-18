-- Run once via privileged Supabase SQL Editor after creating the Auth user.
-- Replace paulomkenya0@gmail.com with the email of a confirmed Auth user you control.
do $$
declare
  admin_id uuid;
begin
  select id into strict admin_id
  from auth.users
  where lower(email)=lower('ADMIN_EMAIL_HAPA') and email_confirmed_at is not null;

  insert into public.dm_profiles(id,display_name)
  values(admin_id,'Admin DarajaMavuno')
  on conflict(id) do nothing;

  insert into public.dm_memberships(user_id,role,state)
  values(admin_id,'admin','approved')
  on conflict(user_id,role) do update set state='approved';
exception
  when no_data_found then
    raise exception 'Akaunti iliyothibitishwa haipatikani. Hakiki email kwenye Authentication > Users.';
end;
$$;
