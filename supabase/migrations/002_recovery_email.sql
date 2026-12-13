-- 2026-12-14 — run once in Supabase → SQL Editor (already included in schema.sql for new projects)
-- 1) The admin account's email becomes casipitianasser29@gmail.com, so "Forgot password" links go there.
--    The sign-in username stays ian.officials@syntax.com.
-- 2) The Gmail address is shown in the "Email" item of the portfolio's personal-info picker.

alter table public.admins add column if not exists username text unique check (username = lower(username));
delete from public.admins where email = 'ian.officials@syntax.com';
insert into public.admins (email, username) values ('casipitianasser29@gmail.com', 'ian.officials@syntax.com')
  on conflict (email) do update set username = excluded.username;

create or replace function public.admin_login_email(login text) returns text
language sql stable security definer set search_path = public as $$
  select a.email from public.admins a
  where a.username = lower(trim(login)) or a.email = lower(trim(login)) limit 1;
$$;
grant execute on function public.admin_login_email(text) to anon, authenticated;

update public.info_items
  set value = 'casipitianasser29@gmail.com', href = 'mailto:casipitianasser29@gmail.com', external = false
  where id = 'email';
