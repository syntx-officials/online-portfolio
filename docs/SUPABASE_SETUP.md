# Connecting the site to Supabase (one-time, ~10 minutes)

The website is static (no server of its own). Everything you edit in **/admin** is stored in Supabase,
and the public page reads it live, so changes show up straight away without a rebuild.

## 1. Create the project
1. Sign in at supabase.com and click **New project** (the free plan is enough).
2. Pick a name (e.g. `ian-portfolio`), a database password (keep it safe — it is *not* your admin password) and the region closest to you (e.g. Singapore).

## 2. Create the tables, rules and storage
1. In the project, open **SQL Editor → New query**.
2. Paste the whole of `supabase/schema.sql` from this folder and click **Run**. It should say *Success*.
   (It is safe to run again later; it won't duplicate or erase anything.)

This creates:
- the site's content tables, pre-filled with what the site shows today;
- security rules: anyone can *read* the site, only the admin account can *change* it;
- two file stores: `media` (public photos) and `credentials` (private: CV, ID photos);
- the checks: CV must be one PDF, Government ID must be images, sizes, email format;
- the calculations: experience period and duration, the totals on the admin Overview;
- the contact-form spam limit (3 messages per email per 10 minutes).

## 3. Create your admin login
The sign-in **username** is `ian.officials@syntax.com`. It is only a name: the actual account email is
`casipitianasser29@gmail.com`, and that is where "Forgot password" links are sent.
1. **Authentication → Users → Add user → Create new user**.
2. Email: `casipitianasser29@gmail.com` · Password: the password you chose · tick **Auto Confirm User**.
3. **Authentication → Sign In / Providers**: turn **off** "Allow new users to sign up".
4. **Authentication → URL Configuration**: add `http://localhost:5173/admin` (and later your live
   address + `/admin`) under **Redirect URLs**, so the reset link opens the admin page.
5. Reset emails: Supabase's built-in mailer only delivers to email addresses of members of your Supabase
   organisation and only a few per hour. If the Gmail address isn't the one you signed up to Supabase with,
   either invite it to the organisation (Organization → Team) or set up your own SMTP
   (Authentication → Emails → SMTP Settings).

Project created before 2026-12-14? Also run `supabase/migrations/002_recovery_email.sql` once in the SQL Editor.

To give another person admin rights later:
`insert into public.admins (email, username) values ('their@email.com', 'their-username');`

## 4. Connect the website
1. **Project Settings → API** (or *Data API* / *API Keys*): copy the **Project URL** and the **anon public** key.
2. In this folder, copy `.env.example` to `.env` and paste them in:
   ```
   PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   PUBLIC_SUPABASE_ANON_KEY=eyJ...
   ```
   The anon key is meant to be public; the security rules above are what protect your data.
   Never put the **service_role** key in this file.
3. Restart `npm run dev`, open http://localhost:5173/admin and sign in.

## 5. When you publish the site
On your host (Netlify, Vercel, Cloudflare Pages…), add the same two variables
(`PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_ANON_KEY`) in its settings, then build with `npm run build`.

## Where things go
| In /admin | Stored in |
|---|---|
| Texts & photo | table `content`, photo in bucket `media/hero/` |
| Personal info | table `info_items` |
| Credentials | table `credentials` (visibility + biography text), `credential_files` + bucket `credentials/` |
| Experience | table `experiences` (+ `experiences_view` for the calculated dates), photos in `media/experience/` |
| Education | table `education` |
| Messages | table `messages` (from the "Build with me" form) |
