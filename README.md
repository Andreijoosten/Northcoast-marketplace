# DR North Coast property marketplace (website MVP)

A bilingual (Spanish/English) website for buying and renting property in Puerto Plata, Sosúa and Cabarete.
The brand name is **Costa Norte Casas** (northcoastcasas.com); change it in `src/config/brand.ts`.

## What's in the MVP

- **Home page** with quick search, latest listings, towns and calls to action.
- **Search** with filters: buy/rent, town and neighbourhood, property type, price (in US$, with RD$ listings converted),
  bedrooms, built and lot size, amenities, "certificate of title only", keyword, and sorting.
- **Listing page**: photo gallery, key facts, rooms, costs, amenities, map, a "Before you call" trust panel
  (title status, title in seller's name, CONFOTUR, last confirmed date), WhatsApp contact and sharing to WhatsApp/Facebook.
- **Owner and agent accounts**: a "List your property" page lets private owners and agents pick the right sign-up; owner listings show "Private owner". Profile has name, agency, WhatsApp, languages, and can switch between owner and agent.
- **Post a listing** from a phone or computer: photos first (resized on the device before upload), location,
  the facts (m², bedrooms, kitchen, living/dining, price and currency, title status, costs, amenities), and a description in
  Spanish and/or English. Agents can save drafts, edit, mark as under offer/sold/rented, confirm "still available", and delete.
- **Seller toolkit** ("Sell it yourself"): the steps of a DR sale, a list of standard agreements (to be drafted by a lawyer),
  a placeholder for the lawyer/notary directory, and six ready-to-copy AI prompts.
- **Admin screen**: hide or delete any listing and suspend accounts that post bad listings.
- **Preview mode**: without database settings, the site runs with 8 fictional sample listings so it can be shown before launch.

- **Automatic listing import**: agents connect AlterEstate, EasyBroker, Wasi, any XML/JSON property feed, or their own website, and their listings (with photos) are imported and kept in sync every day.

Not in this first version (planned next): map search, AI-written descriptions, phone/SMS login, saved searches and alerts,
duplicate detection, bulk CSV upload, short-term rentals.

## Setting it up (one time, about 20 minutes)

### 1. Supabase (database, logins and photo storage)

1. Create a free account at [supabase.com](https://supabase.com) and click **New project**. Pick a region close to the DR (for example *East US*).
2. Open **SQL Editor > New query**, paste the whole file [`supabase/migrations/0001_initial_schema.sql`](supabase/migrations/0001_initial_schema.sql), and click **Run**. It creates the tables, the security rules and the photo storage.
   Then do the same with [`supabase/migrations/0002_grants_and_profile_backfill.sql`](supabase/migrations/0002_grants_and_profile_backfill.sql), which gives the website permission to use those tables.
   Then do the same with [`supabase/migrations/0003_admin_moderation.sql`](supabase/migrations/0003_admin_moderation.sql), which adds the admin screen. Before you click **Run**, change the email on its last line to the email you log in with: that account becomes the admin.
   Then do the same with [`supabase/migrations/0004_owner_accounts.sql`](supabase/migrations/0004_owner_accounts.sql), which lets private owners sign up as owners (their listings show "Private owner").
   Then do the same with [`supabase/migrations/0005_listing_imports.sql`](supabase/migrations/0005_listing_imports.sql), which adds the automatic listing import.
3. Open **Authentication > URL Configuration** and set **Site URL** to your website address (your Vercel address until you have a domain).
   Under **Redirect URLs** add `https://YOUR-SITE/auth/callback`.
4. Open **Project Settings > API Keys** and copy the **Project URL** and the **publishable key**. Never share the *secret* key.

### 2. Vercel (hosting)

1. Create a free account at [vercel.com](https://vercel.com) with your GitHub login, click **Add New > Project**, and import this repository.
2. Before clicking **Deploy**, open **Environment Variables** and add the three values from [`.env.example`](.env.example):
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and `NEXT_PUBLIC_SITE_URL`.
   If you add or change them later, redeploy (Deployments > ⋯ > Redeploy) because they are built into the site.
3. Click **Deploy**. Every change merged on GitHub then goes live automatically.

Without step 2 the site still deploys, in preview mode with sample listings.

## Sign-up emails from your own domain (recommended)

Supabase's built-in email only sends a few emails per hour, so new sign-ups can hit "email rate limit exceeded". Send them through Resend instead (free: 3,000 emails a month, 100 a day):

1. Create an account at [resend.com](https://resend.com), go to **Domains > Add domain**, enter `northcoastcasas.com`, then click **Auto Configure** (it adds the DNS records in Vercel for you) and wait until the domain shows **Verified**.
2. In Resend, go to **API Keys > Create API key** (permission: Sending access) and copy the key (starts with `re_`).
3. In Supabase, go to **Authentication > Emails > SMTP Settings**, switch on **Enable custom SMTP** and enter: sender email `no-reply@northcoastcasas.com`, sender name `Costa Norte Casas`, host `smtp.resend.com`, port `465`, username `resend`, password = the API key. Save.
4. Still in Supabase, open **Authentication > Emails > Templates > Confirm signup**, set the subject to `Confirma tu cuenta / Confirm your account · Costa Norte Casas` and paste [`supabase/templates/confirm-signup.html`](supabase/templates/confirm-signup.html) into the message body. Save.
5. Optional: in **Authentication > Rate Limits**, raise "emails sent per hour" (30 by default with custom SMTP).

## Install on phones (PWA)

The site can be installed like an app ("Add to Home Screen"): it has an app manifest, icons (`public/icons`, `src/app/apple-icon.png`) and a small service worker (`public/sw.js`) that shows an offline page when there is no connection. Phones get a small "Install the app" banner: a one-tap Install button on Android, and Share > Add to Home Screen steps on iPhone. "Not now" hides it for 30 days.

## Legal pages

Draft Terms of Use and Privacy Policy (Spanish and English) are in `src/content/legal.ts` and shown at `/terms` and `/privacy`. Fill in the owning company in `legalEntity` in `src/config/brand.ts`.

## Google Analytics (optional)

1. At [analytics.google.com](https://analytics.google.com), create a GA4 property with a **Web** data stream for `https://northcoastcasas.com` and copy its **Measurement ID** (starts with `G-`).
2. In Vercel, open the project > **Settings > Environment Variables**, add `NEXT_PUBLIC_GA_ID` with that ID, then redeploy (**Deployments** > ⋯ on the latest > **Redeploy**).

Visitors see a small cookie notice and Analytics only loads after they click **Accept**. They can change their choice with **Cookie settings** in the footer.

## Removing bad listings (admin)

Log in with the admin account and open **My listings > Admin** (or go to `/en/dashboard/admin`). On the **Listings** tab you can hide a listing (it disappears from the site but the agent keeps it), show it again, or delete it for good. On the **Accounts** tab you can suspend an account: all its listings disappear from the site and it can no longer post or edit until you lift the suspension. To make another person an admin, run this in the Supabase SQL Editor with their email:

```sql
update public.profiles set role = 'admin'
where id in (select id from auth.users where email = 'their@email.com');
```

## Changing things yourself

| To change | Edit |
| --- | --- |
| Brand name, tagline, contact email, WhatsApp, peso exchange rate | `src/config/brand.ts` |
| Towns, neighbourhoods, property types, amenities, title statuses | `src/config/listing-options.ts` |
| Any website text | `src/i18n/en.ts` (English) and `src/i18n/es.ts` (Spanish) |
| Seller toolkit steps, agreements, AI prompts | `src/content/toolkit.ts` |
| Colours | top of `src/app/globals.css` |

## For developers

Next.js 16 (App Router, Cache Components) + Supabase (`@supabase/ssr`), Tailwind CSS 4, TypeScript.

```bash
npm install
cp .env.example .env.local   # optional; leave empty for preview mode
npm run dev                  # http://localhost:3000
npm run build && npm run lint
```

- Routes live under `src/app/[lang]/` (`es` and `en`); `src/proxy.ts` picks the language and refreshes the Supabase session.
- Public reads (`src/lib/data.ts`) are cached with `"use cache"` and tagged `listings`; server actions call `updateTag("listings")`.
- Row-level security in the migration makes sure agents can only change their own listings, photos and profile.
- To test against a local database: `npx supabase init`, copy the migration into `supabase/migrations/`, `npx supabase start`,
  and put the printed API URL and publishable key in `.env.local`.
- Before public launch: have a developer do a security review, and a DR lawyer review the toolkit text and agreement templates.

## Automatic listing import (agents' CRMs and websites)

Agents open **My listings > Import listings** and connect where their listings live today:

| Source | What the agent pastes | Notes |
| --- | --- | --- |
| AlterEstate | Public API Token (AlterEstate > Settings > Public API Token) | Sale and long-term rent prices become separate listings. |
| EasyBroker | API key (EasyBroker > Settings > Integrations > API) | Only published properties; holiday rentals are skipped. |
| Wasi | Company id + token (from Wasi support, Pro/Enterprise plans) | |
| Another CRM | XML or JSON feed address (Kyero v3 and most portal feeds) | For NovoProspect, Linker Estate, RealterHub, Inmovilla and others that export a feed. |
| Own website | Website address | Reads property pages via the sitemap and their structured data. Pages without a clear price, town or sale/rent type become drafts marked "Needs details". |

The first import runs as soon as they connect. After that, a daily job (see `vercel.json`, 09:00 UTC = 5 AM in the DR) adds new properties, updates prices and photos, and hides (as drafts) properties that were removed from the source. If an agent edits an imported listing on our site, the import stops changing that listing until they click **Sync again**. Photos are linked from the agent's CRM, not copied, so they use no storage. Title details (deslinde) are never imported; rentals never show them.

### Turning it on (one time)

1. Run `supabase/migrations/0005_listing_imports.sql` in the Supabase SQL Editor (see step 2 above).
2. In Supabase, open **Project Settings > API Keys**, find **Secret keys** and copy the key that starts with `sb_secret_` (click **Reveal** first; create one if there is none).
3. In Vercel, open the project > **Settings > Environment Variables** and add:
   - `SUPABASE_SECRET_KEY` = the secret key from step 2.
   - `CRON_SECRET` = any long random password (for example 32 letters and numbers). Vercel sends it with the daily call so nobody else can start the import.
4. Redeploy (**Deployments** > ⋯ on the latest > **Redeploy**). The daily job then shows under **Settings > Cron Jobs**, where **Run** starts it by hand.
