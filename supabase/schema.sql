-- =====================================================================
--  Ian Asser C. portfolio — Supabase schema (run once in SQL Editor)
--  Everything the site shows, plus all rules and calculations, lives here:
--    • tables + seed data (matches the current site)
--    • Row Level Security: visitors read, ONLY the admin writes
--    • Storage buckets: `media` (public photos), `credentials` (private files, served via signed URLs)
--    • validation (file types, CV = 1 PDF, ID = images, email format, lengths)
--    • calculations (experience duration + period label, admin dashboard counts)
--    • contact-form spam guard (max 3 messages per email per 10 minutes)
--  Safe to re-run: uses IF NOT EXISTS / OR REPLACE / ON CONFLICT.
-- =====================================================================

-- ---------- Admins (who may edit) ------------------------------------
-- email    = the Supabase Auth account's email (where "Forgot password" links are sent)
-- username = what the owner types on the sign-in page (resolved to the email by admin_login_email())
create table if not exists public.admins (
  email text primary key check (email = lower(email))
);
alter table public.admins add column if not exists username text unique check (username = lower(username));
delete from public.admins where email = 'ian.officials@syntax.com';  -- old setup: the username used to be the account email
insert into public.admins (email, username) values ('casipitianasser29@gmail.com', 'ian.officials@syntax.com')
  on conflict (email) do update set username = excluded.username;

-- sign-in / forgot password: turns the typed username into the account email (null if it isn't an admin)
create or replace function public.admin_login_email(login text) returns text
language sql stable security definer set search_path = public as $$
  select a.email from public.admins a
  where a.username = lower(trim(login)) or a.email = lower(trim(login)) limit 1;
$$;
grant execute on function public.admin_login_email(text) to anon, authenticated;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins a where a.email = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;
grant execute on function public.is_admin() to anon, authenticated;

alter table public.admins enable row level security;
drop policy if exists "admins: admin reads" on public.admins;
create policy "admins: admin reads" on public.admins for select using (public.is_admin());

-- shared trigger: keep updated_at fresh
create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;

-- ---------- Site texts + photos (key/value) --------------------------
-- Multi-line values use "\n" between lines. Photo values are storage paths in the `media` bucket.
create table if not exists public.content (
  key        text primary key,
  value      text not null default '',
  updated_at timestamptz not null default now()
);
drop trigger if exists content_touch on public.content;
create trigger content_touch before update on public.content for each row execute function public.touch_updated_at();

insert into public.content (key, value) values
  ('hero.tagline',        E'Don’t let me hold your tools\nor your vehicles will get wings'),
  ('hero.name',           'Ian Asser C.'),
  ('hero.title',          E'Heavy\nEquipment\nTechnician'),
  ('hero.blurb',          E'Engines, machines and\neverything that moves.\nDiagnosed. Repaired.\nBuilt to keep running.'),
  ('hero.photo',          ''),   -- empty = keep the photo built into the site
  ('hero.photo_alt',      'Ian Asser in a cream short-sleeve shirt, grey trousers and amber-tinted glasses sitting on a woven bar stool under pendant lamps'),
  ('hero.photo_label',    'Ready to work'),
  ('panel.title',         'Personal Information'),
  ('panel.description',   'My credentials in one place: full name, contact number, email and resume (CV).'),
  ('experience.blurb',    'Every job is diagnosed with purpose. Explore the machines I keep running.'),
  ('education.lines',     E'From the classroom\nto the workshop floor.\nAlways learning.'),
  ('education.reserved',  'This spot is reserved for my own company in the future.'),
  ('footer.cta_title',    'Got a machine down?'),
  ('footer.cta_text',     E'Tell me what’s wrong.\nI’ll get it running again.'),
  ('footer.services',     E'Engine diagnostics\nRepair & overhaul\nPreventive maintenance\nHydraulics & electrical')
on conflict (key) do nothing;

-- ---------- Personal-information picker ------------------------------
create table if not exists public.info_items (
  id       text primary key,                     -- e.g. 'contact'
  label    text not null check (length(label) between 1 and 40),
  value    text,                                 -- null = shows "Coming soon"
  href     text,                                 -- tel:, mailto:, https://
  external boolean not null default false,
  sort     int not null default 0
);
insert into public.info_items (id, label, value, href, external, sort) values
  ('full-name', 'Full name',      'Ian Asser Mudlong Casipit', null, false, 1),
  ('contact',   'Contact number', '09555888187', 'tel:09555888187', false, 2),
  ('email',     'Email',          'casipitianasser29@gmail.com', 'mailto:casipitianasser29@gmail.com', false, 3),
  ('facebook',  'Facebook',       'facebook.com/ianasser.casipit', 'https://www.facebook.com/ianasser.casipit', true, 4),
  ('instagram', 'Instagram',      null, null, true, 5)
on conflict (id) do nothing;

-- ---------- Credentials: CV (PDF), Government ID (images), Biography (text) ----------
create table if not exists public.credentials (
  kind       text primary key check (kind in ('cv', 'id', 'bio')),
  label      text not null,
  published  boolean not null default true,      -- false = hidden from visitors (files not downloadable)
  bio        text not null default '' check (length(bio) <= 20000),
  sort       int not null default 0,
  updated_at timestamptz not null default now()
);
drop trigger if exists credentials_touch on public.credentials;
create trigger credentials_touch before update on public.credentials for each row execute function public.touch_updated_at();
insert into public.credentials (kind, label, published, sort) values
  ('cv', 'CV', true, 1), ('id', 'Government ID', false, 2), ('bio', 'Biography', true, 3)
on conflict (kind) do nothing;

create table if not exists public.credential_files (
  id         uuid primary key default gen_random_uuid(),
  kind       text not null references public.credentials(kind) on delete cascade,
  path       text not null unique,               -- object name in the `credentials` bucket
  name       text not null,                      -- original file name (used for downloads)
  mime       text not null,
  size       bigint not null check (size > 0 and size <= 15 * 1024 * 1024),
  sort       int not null default 0,
  created_at timestamptz not null default now()
);
-- the CV is exactly one file
create unique index if not exists credential_files_one_cv on public.credential_files (kind) where kind = 'cv';

-- file-type rules: CV must be a PDF, ID must be images, Biography has no files
create or replace function public.check_credential_file() returns trigger language plpgsql as $$
begin
  if new.kind = 'cv'  and new.mime <> 'application/pdf' then raise exception 'The CV must be a PDF file.'; end if;
  if new.kind = 'id'  and new.mime not like 'image/%'    then raise exception 'The Government ID must be photos (image files).'; end if;
  if new.kind = 'bio' then raise exception 'The Biography is written text, not a file.'; end if;
  return new;
end $$;
drop trigger if exists credential_files_check on public.credential_files;
create trigger credential_files_check before insert or update on public.credential_files
  for each row execute function public.check_credential_file();

-- ---------- Experience -------------------------------------------------
create table if not exists public.experiences (
  id          uuid primary key default gen_random_uuid(),
  title       text not null check (length(title) between 1 and 120),
  company     text not null default '' check (length(company) <= 120),
  location    text not null default '' check (length(location) <= 120),
  start_date  date,
  end_date    date,                               -- null = present
  description text not null default '' check (length(description) <= 4000),
  photo_path  text,                               -- object name in the `media` bucket
  published   boolean not null default true,
  sort        int not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint experiences_dates check (end_date is null or start_date is null or end_date >= start_date)
);
drop trigger if exists experiences_touch on public.experiences;
create trigger experiences_touch before update on public.experiences for each row execute function public.touch_updated_at();

-- ---------- Duration maths (shared by experience cards + admin overview) ----------
-- months between two dates, counting both the first and the last month (Jan → Jan = 1 month); end null = today
create or replace function public.months_between(start_date date, end_date date) returns int
language sql stable as $$  -- stable, not immutable: "present" means today
  select case when start_date is null then null else
    (extract(year  from age(coalesce(end_date, current_date), start_date)) * 12
   + extract(month from age(coalesce(end_date, current_date), start_date)))::int + 1 end;
$$;
-- 27 → "2 yrs 3 mos", 12 → "1 yr", 1 → "1 mo"
create or replace function public.months_label(n int) returns text
language sql immutable as $$
  select case when n is null or n <= 0 then '' else trim(
    case when n / 12 > 0 then (n / 12)::text || case when n / 12 = 1 then ' yr ' else ' yrs ' end else '' end ||
    case when n % 12 > 0 then (n % 12)::text || case when n % 12 = 1 then ' mo' else ' mos' end else '' end) end;
$$;

-- each card's period ("Jan 2023 – Present") and duration ("2 yrs 3 mos") are calculated here
create or replace view public.experiences_view with (security_invoker = true) as
select e.*,
  public.months_between(e.start_date, e.end_date) as months,
  case when e.start_date is null then '' else
    to_char(e.start_date, 'Mon YYYY') || ' – ' || coalesce(to_char(e.end_date, 'Mon YYYY'), 'Present')
  end as period_label,
  public.months_label(public.months_between(e.start_date, e.end_date)) as duration_label
from public.experiences e;

-- drag-to-reorder: saves the new order in one call
create or replace function public.reorder_experiences(ids uuid[]) returns void
language plpgsql security invoker as $$
begin
  if not public.is_admin() then raise exception 'Not allowed'; end if;
  update public.experiences e set sort = x.ord
  from unnest(ids) with ordinality as x(id, ord) where e.id = x.id;
end $$;

-- ---------- Education ---------------------------------------------------
create table if not exists public.education (
  id     text primary key,                        -- 'college' | 'shs' | 'elementary'
  level  text not null check (length(level) between 1 and 40),
  school text not null check (length(school) between 1 and 120),
  href   text,
  sort   int not null default 0
);
insert into public.education (id, level, school, href, sort) values
  ('college',    'College',            'Monark Foundation Inc.', 'https://www.facebook.com/monarkfoundationsanpedro', 1),
  ('shs',        'Senior High School', 'Tabuk City National High School', null, 2),
  ('elementary', 'Elementary',         'Casigayan Elementary School', null, 3)
on conflict (id) do nothing;

-- ---------- Contact-form messages ----------------------------------------
create table if not exists public.messages (
  id         uuid primary key default gen_random_uuid(),
  first_name text not null check (length(first_name) between 1 and 80),
  last_name  text not null check (length(last_name) between 1 and 80),
  email      text not null check (email ~* '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$' and length(email) <= 160),
  company    text not null default '' check (length(company) <= 120),
  message    text not null check (length(message) between 10 and 5000),
  is_read    boolean not null default false,
  created_at timestamptz not null default now()
);
-- spam guard: at most 3 messages from the same email in 10 minutes
create or replace function public.limit_messages() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.messages
      where lower(email) = lower(new.email) and created_at > now() - interval '10 minutes') >= 3 then
    raise exception 'Too many messages. Please try again in a few minutes.';
  end if;
  new.is_read := false;
  return new;
end $$;
drop trigger if exists messages_limit on public.messages;
create trigger messages_limit before insert on public.messages for each row execute function public.limit_messages();

-- ---------- Admin dashboard counts ------------------------------------------
create or replace function public.admin_stats() returns json
language plpgsql stable security invoker as $$
begin
  if not public.is_admin() then raise exception 'Not allowed'; end if;
  return json_build_object(
    'unread_messages', (select count(*) from public.messages where not is_read),
    'messages',        (select count(*) from public.messages),
    'experiences',     (select count(*) from public.experiences),
    'published_experiences', (select count(*) from public.experiences where published),
    'total_months',    (select coalesce(sum(months), 0) from public.experiences_view where published),
    'total_label',     public.months_label((select coalesce(sum(months), 0) from public.experiences_view where published)::int),
    'credential_files',(select count(*) from public.credential_files)
  );
end $$;

-- =====================================================================
--  Row Level Security
-- =====================================================================
alter table public.content          enable row level security;
alter table public.info_items       enable row level security;
alter table public.credentials      enable row level security;
alter table public.credential_files enable row level security;
alter table public.experiences      enable row level security;
alter table public.education        enable row level security;
alter table public.messages         enable row level security;

-- public read
drop policy if exists "content: read"   on public.content;     create policy "content: read"   on public.content     for select using (true);
drop policy if exists "info: read"      on public.info_items;  create policy "info: read"      on public.info_items  for select using (true);
drop policy if exists "edu: read"       on public.education;   create policy "edu: read"       on public.education   for select using (true);
drop policy if exists "creds: read"     on public.credentials; create policy "creds: read"     on public.credentials for select using (true);
drop policy if exists "cred files: read published" on public.credential_files;
create policy "cred files: read published" on public.credential_files for select using (
  public.is_admin() or exists (select 1 from public.credentials c where c.kind = credential_files.kind and c.published)
);
drop policy if exists "exp: read published" on public.experiences;
create policy "exp: read published" on public.experiences for select using (published or public.is_admin());

-- admin write (all tables)
do $$
declare t text;
begin
  foreach t in array array['content','info_items','credentials','credential_files','experiences','education'] loop
    execute format('drop policy if exists "%1$s: admin write" on public.%1$I', t);
    execute format('create policy "%1$s: admin write" on public.%1$I for all using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- messages: anyone may send; only the admin reads / marks read / deletes
drop policy if exists "messages: anyone sends" on public.messages;
create policy "messages: anyone sends" on public.messages for insert with check (true);
drop policy if exists "messages: admin reads"  on public.messages;
create policy "messages: admin reads"  on public.messages for select using (public.is_admin());
drop policy if exists "messages: admin updates" on public.messages;
create policy "messages: admin updates" on public.messages for update using (public.is_admin()) with check (public.is_admin());
drop policy if exists "messages: admin deletes" on public.messages;
create policy "messages: admin deletes" on public.messages for delete using (public.is_admin());

grant select on public.experiences_view to anon, authenticated;
grant execute on function public.reorder_experiences(uuid[]) to authenticated;
grant execute on function public.admin_stats() to authenticated;

-- =====================================================================
--  Storage
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('media', 'media', true, 10485760, array['image/jpeg','image/png','image/webp','image/avif','image/gif']),
  ('credentials', 'credentials', false, 15728640, array['application/pdf','image/jpeg','image/png','image/webp','image/heic','image/heif','image/gif','image/bmp','image/tiff','image/avif'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- media: public bucket (anyone can view by URL); only admin uploads/changes
drop policy if exists "media: admin write" on storage.objects;
create policy "media: admin write" on storage.objects for all to authenticated
  using (bucket_id = 'media' and public.is_admin()) with check (bucket_id = 'media' and public.is_admin());

-- credentials: private. Visitors may only fetch (signed URL) files of a PUBLISHED credential.
drop policy if exists "credentials: read published" on storage.objects;
create policy "credentials: read published" on storage.objects for select using (
  bucket_id = 'credentials' and (
    public.is_admin() or exists (
      select 1 from public.credential_files f join public.credentials c on c.kind = f.kind
      where f.path = storage.objects.name and c.published
    )
  )
);
drop policy if exists "credentials: admin write" on storage.objects;
create policy "credentials: admin write" on storage.objects for all to authenticated
  using (bucket_id = 'credentials' and public.is_admin()) with check (bucket_id = 'credentials' and public.is_admin());
