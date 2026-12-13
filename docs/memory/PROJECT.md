# Project

**Goal:** Portfolio website. Landing page ("Por") = exact copy of the user's reference design (a technical-apparel e-commerce layout originally branded "TERRAIN"; now branded with the user's name, "IAN ASSER").

**Reference images:** two screenshots supplied in chat on 2026-12-13 (1: header + hero + mission band; 2: collection carousel + feature strip + footer). Full written spec in `DESIGN_SPEC.md`, so the images aren't needed again.

**Stack:** Astro 7 (static output) + Tailwind CSS 4 (via `@tailwindcss/vite`) + TypeScript for small client scripts. **Backend: Supabase only** (`@supabase/supabase-js`, browser-side; DB, Auth, Storage) — serverless, no API routes. Font: Barlow (Google Fonts). Path alias `@/` → `src/`.

## Folder map
```
astro.config.mjs              Astro + Tailwind vite plugin, port 5173, dev toolbar off
src/
  pages/index.astro           landing page: assembles sections in order
  layouts/BaseLayout.astro    <html>, head, fonts, global.css
  styles/global.css           Tailwind import, @theme tokens, .label/.vtext, carousel slot CSS
  data/site.ts                ALL copy/content (nav, hero, product, stats, products, features, footer)
  components/
    layout/   Header, Footer
    sections/ Hero, MissionBand, Collection, FeatureStrip
    product/  ProductPanel (hero right column), InfoSelect (personal-info picker), CredentialSelect (CV/ID/bio picker), CredentialPreview (portrait popup + blur), ProductCard (carousel)
    contact/  ContactDialog ("Build with me" form modal)
    ui/       Icon (all SVG icons), Photo (blank image slot), ArrowButton, Wordmark, SyntaxLogo, FormField
  scripts/    main.ts (entry) → carousel.ts, credential-select.ts, credential-preview.ts, shop-notice.ts, info-select.ts, contact-dialog.ts, live-content.ts (Supabase → page)
  scripts/admin/  admin.ts (whole /admin app), dom.ts (h() helper — text only, never innerHTML)
  lib/        supabase.ts (client + row types; null when .env missing), credentials.ts (CV/ID/Bio load, signed URLs, download)
  pages/      index.astro, admin.astro (/admin, noindex)
supabase/schema.sql   ALL backend: tables, seed, RLS, storage buckets, triggers (file-type rules, spam limit), calc functions/view
docs/SUPABASE_SETUP.md  owner's one-time setup steps (.env: PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY)
public/       favicon.svg, images/ (GRADED photos served by the site)
assets/originals/  untouched original photos (not shipped; source for grading)
tools/grade-photo.ps1  colour-grades a photo to the site look (see below)
docs/memory/  memory files
.claude/      skills/ and launch.json (preview config "site")
```

## Commands
- `npm run dev` → http://localhost:5173
- `npm run build` → `dist/` (static, host anywhere)
- `npm run preview`

## How to change things
- Text → `src/data/site.ts` only.
- Colors/fonts/easing → `@theme` in `src/styles/global.css`.
- Add a photo → save original to `assets/originals/x.jpg`, grade it into `public/images/x.jpg`, then set `src` (+ alt, size, focal point) in `site.ts`.
- Site photo grade ("terrain": dark, desaturated, cool/earthy, sky shade + vignette) — use these exact settings for every photo so they match:
  `powershell -NoProfile -ExecutionPolicy Bypass -File tools\grade-photo.ps1 -In assets\originals\x.jpg -Out public\images\x.jpg -Saturation 0.22 -Exposure 0.72 -Contrast 1.18 -Cool 0.08 -TopShade 0.4 -Vignette 0.45`
  (drop `-TopShade` to 0 for studio/product shots with no sky)
