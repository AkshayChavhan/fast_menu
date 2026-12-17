# fast_menu — Setup Walkthrough

A step-by-step guide to get fast_menu running locally, from zero to a working
menu. Takes ~10 minutes. No prior Supabase experience needed.

You'll do four things:

1. [Create a Supabase project](#1-create-a-supabase-project)
2. [Run the database schema](#2-run-the-database-schema)
3. [Wire up environment variables](#3-wire-up-environment-variables)
4. [Run the app & create your first menu](#4-run-the-app)

For local development only, you can then
[load a sample restaurant](#5-local-development-only-load-a-sample-restaurant).

---

## Prerequisites

- **Node.js 20 or newer** — check with `node --version`
- **A [Supabase](https://supabase.com) account** — free, sign up with GitHub or email
- The repo cloned and dependencies installed:

  ```bash
  git clone https://github.com/AkshayChavhan/fast_menu.git
  cd fast_menu
  npm install
  ```

---

## 1. Create a Supabase project

1. Go to **https://supabase.com/dashboard** and sign in.
2. Click **New project**.
3. Fill in:
   - **Name**: `fast-menu` (anything)
   - **Database Password**: click **Generate a password** and save it somewhere
     (you won't need it for this app, but Supabase requires one).
   - **Region**: pick the one closest to you.
4. Click **Create new project** and wait ~2 minutes while it provisions.

---

## 2. Run the database schema

This creates all tables, security policies, the image storage bucket, and a
trigger that gives every new signup a starter restaurant.

1. In your project, open the **SQL Editor** (left sidebar, the `</>` icon).
2. Click **+ New query**.
3. Open [`supabase/migrations/`](../supabase/migrations/) in this repo. Start with
   the baseline file, copy its **entire** contents, and paste into the editor.
4. Click **Run** (or press Ctrl/Cmd + Enter).
5. You should see **Success. No rows returned** — that's correct.
6. Repeat for every later file in the folder, in filename order. Each one is a
   forward-only migration that adds a feature on top of the baseline.

> Re-running the baseline later is safe; it uses `create ... if not exists` and
> `drop policy if exists`. Later migrations are written to be re-runnable too.

**Verify (optional):** open the **Table Editor** — you should now see the
`profiles`, `restaurants`, `categories`, `dishes`, and `dish_pairings` tables.

---

## 3. Wire up environment variables

The app needs your project's API URL and keys.

1. In Supabase, go to **Project Settings** (gear icon) → **API**.
2. You'll need three values from this page:
   - **Project URL** — under "Project URL" (looks like
     `https://abcdefgh.supabase.co`)
   - **anon public** key — under "Project API keys"
   - **service_role** key — under "Project API keys" (click to reveal). This is
     secret — treat it like a password.

3. In the repo, create your local env file from the template:

   ```bash
   cp .env.example .env.local
   ```

4. Open `.env.local` and fill in the values:

   ```dotenv
   NEXT_PUBLIC_SUPABASE_URL=https://abcdefgh.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...   # the anon public key
   SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOi...        # the service_role key
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   ```

> `.env.local` is gitignored — your secrets never get committed. That's why it
> isn't in the repo and you create it yourself.

### (Recommended for local dev) turn off email confirmation

By default Supabase emails a confirmation link on signup. For local testing it's
easier to skip it:

1. Go to **Authentication** → **Sign In / Providers** → **Email**.
2. Turn **off** "Confirm email".
3. Save.

Now signups log you straight in. (Leave it **on** for production.)

---

## 4. Run the app

```bash
npm run dev
```

Open **http://localhost:3000**.

1. Click **Get started** and sign up with any email + password.
2. You land in the **dashboard** — a starter restaurant ("My Restaurant") was
   created for you automatically.
3. Go to **Settings**: set your restaurant name, a URL **slug** (e.g.
   `bella-italia`), currency, and languages. Toggle **Publish** on.
4. Go to **Menu**: add categories and dishes, set prices, tag allergens, upload
   photos, and try the **86 toggle** to mark a dish sold-out.
5. Go to **QR**: download your QR code or print a table tent.
6. Visit your live public menu at **http://localhost:3000/m/your-slug**.

That's it — you have a working QR menu. 🎉

---

## 5. (Local development only) Load a sample restaurant

To have a menu to look at while developing, load a fictional restaurant into a
**local or throwaway** database:

1. Make sure you've **signed up at least once** (step 4) — the restaurant needs
   a user to own it.
2. In Supabase **SQL Editor**, open a new query, paste the contents of
   [`supabase/seed.sql`](../supabase/seed.sql), and **Run**.
3. Visit **http://localhost:3000/m/demo** — you'll see *The Copper Fork* with
   categories, photos, allergens, a sold-out dish, multiple languages, and
   upsell pairings.

Re-running `seed.sql` resets it to a clean state.

**Never run it on the production database.** The live site shows only real
restaurants: nothing links to `/m/demo`, and a seeded restaurant would be a
public page of invented data that also counts as a restaurant on `/admin`. If
one is there already, remove it with:

```sql
delete from public.restaurants where slug = 'demo';
```

---

## 6. The free trial, staff logins and platform admins

Every new restaurant claims a **one-time 15-day trial** right after signup.
The owner enters the hotel's mobile number, city, pincode and (optionally)
GSTIN; a number or GSTIN that already activated a trial is refused, and a
look-alike name in the same pincode is parked for a platform admin to review.

**Phone verification.** By default the mobile number must be confirmed by an
SMS code, which needs a provider:

1. Supabase → **Authentication** → **Sign In / Providers** → **Phone**.
2. Enable it, pick a provider (Twilio, MessageBird, Textlocal or Vonage) and
   paste its credentials.

Until that is set up, switch the OTP off (every duplicate check still runs):

```sql
update public.platform_settings set value = 'none' where key = 'trial_verification';
```

Set it back to `'phone'` once SMS works.

**Platform admins.** Flagged claims are reviewed at `/admin/trials`. Allow
yourself in as the project owner with:

```sql
insert into public.platform_admins (email, role) values ('you.com', 'project_owner');
```

There are two levels. An **admin** can look: `/admin` (every restaurant's
plan, setup and order activity, and who needs a follow-up), `/admin/plans`
(read only), `/admin/trials`, `/admin/leads`, and `/admin/restaurants/<id>`,
a read-only page with one restaurant's profile, plan, switches, staff and
menu — never its orders, takings, guests or review text. A **project owner**
can also change things: set plans, see `/admin/payments` (what restaurants
paid us), and add or remove admins at `/admin/admins`. Every such change is
written to `platform_audit` and shown on that page. The last project owner
cannot be removed or demoted. Everyone outside the list gets a 404 on all of
it; an admin gets a 404 on the owner-only pages. Operators land on `/admin`
after sign-in, not the dashboard. Add an operator's email to the list
*before* they first sign in and they are not given the starter restaurant
every signup otherwise gets; one created earlier shows under "Placeholder
restaurants" on `/admin/admins`, where a project owner can remove it (only
while it is unpublished and empty).

**Usage.** `/admin/usage` (project owner) shows each plan's limits, what is
used and what is left: the database and image storage are measured from
inside, with a "full in about N months" projection from the order rate;
meters the vendors keep to themselves (bandwidth, Realtime, credits) link to
their dashboards. Set `HOSTING_PROVIDER`, `HOSTING_PLAN` and `SUPABASE_PLAN`
in the environment so the right limits show; without them the page assumes
the cheapest plan and says so. `GITHUB_USAGE_TOKEN` + `GITHUB_BILLING_OWNER`
(optional) read the Actions minutes live.

**Leads.** `/admin/leads` drills down state → district → city (2,700 Indian
cities and towns, seeded from Wikidata with Census populations) and keeps a
per-restaurant log of every call: status, what was discussed, what is
pending, and when to go back. "Fetch from OpenStreetMap" pulls the
restaurants OSM has mapped around a city, free and without a key; it is
thin outside the metros and rarely records a phone or website, so a row
starting as "Not recorded" means nobody has checked, not that they have
none. Add the rest by hand as callers find them, or **Import JSON**: a file
per city with names, phones, Google rating, Zomato/Swiggy presence and
whether they already have a QR menu — the modal gives you a prompt to
paste into Claude (web search on) that answers in the right shape, and a
template. Anything unknown is written as "NA" and stays unknown; it is
never read as "no". Re-importing updates and never duplicates, and never
overwrites what a caller typed — unless a project owner chooses **remove
and replace**, which deletes the city's list and its call logs first; that
asks for a tick and is written to the audit log. A lead whose phone or name matches a
signed-up restaurant is flagged "Already a customer".

**Welcome video.** An owner can upload a short clip (MP4/WebM, up to 15 MB)
or paste a YouTube link under Settings → Welcome video. A link takes no
storage but embeds YouTube's player, which shows its own logo, may flash the
title, and can run an ad on a monetised video; a file never does. It plays muted behind the menu's name and
description, under a dark gradient — 70% at the top down to 30% at the
bottom — so the text stays readable; a menu without one keeps the plain
banner. Clips live in the `menu-videos` bucket with the same tenant rule as
photos. A 10–15 second 720p clip is 2–4 MB, served once per guest and then
cached by their browser for a year.

**Push notifications (optional).** Waiters can get a buzz when a guest orders
or calls. Generate a key pair once and put it in the env:

```bash
npx web-push generate-vapid-keys
```

```dotenv
NEXT_PUBLIC_VAPID_PUBLIC_KEY=...
VAPID_PRIVATE_KEY=...
VAPID_SUBJECT=mailto:you.com
```

Without the keys the bell in the waiter app is hidden and nothing is sent.

**Staff logins.** Owners and managers add managers, cashiers, waiters and
kitchen staff under **Staff** in the dashboard. Accounts are created with the
service-role key, so `SUPABASE_SERVICE_ROLE_KEY` must be set. Waiters land in
`/waiter` and kitchen staff in `/kitchen` when they sign in at the usual
login page.

---

## Troubleshooting

| Symptom | Cause & fix |
| --- | --- |
| Pages error / "Invalid API key" | `.env.local` values are wrong or missing. Double-check the URL and anon key, then restart `npm run dev`. |
| Signup "succeeds" but you're not logged in | Email confirmation is on. Either click the emailed link, or turn off "Confirm email" (step 3). |
| Public menu shows "menu not found" | The restaurant isn't **published**, or the slug in the URL doesn't match. Publish it under Settings. |
| Dish photos don't upload | The `menu-images` storage bucket wasn't created — re-run the baseline migration. |
| Upload fails with "exceeded the maximum allowed size" or "mime type … is not supported" | The bucket caps images at 1 MB and JPG/PNG/WebP. The app shrinks larger photos before sending, so this only appears for an upload that bypassed it, or an image that could not be shrunk enough. |
| `/m/demo` is empty / errors | You ran `seed.sql` before signing up. Sign up first, then re-run the seed. |
| Signup lands on "Activate your free trial" and no SMS arrives | No phone provider is configured. Set `trial_verification` to `none` (section 6) or configure the provider. |
| "Add staff" fails with a service-role error | `SUPABASE_SERVICE_ROLE_KEY` is missing from `.env.local` (or Vercel). |
| Env changes not taking effect | Restart the dev server — Next.js only reads `.env.local` at startup. |

---

## Going to production (Netlify)

Fast Menu runs at **https://menu.makemeonline.in**, on Netlify's free plan (it allows paid products;
Vercel's free Hobby plan does not).

1. The Netlify site `fastmenu-app` builds this repo. Under **Domain management**, add
   `menu.makemeonline.in`. At the domain's DNS host, add a CNAME record `menu` →
   `fastmenu-app.netlify.app`; Netlify then issues the HTTPS certificate.
2. Add the environment variables in Netlify's site settings, with
   `NEXT_PUBLIC_SITE_URL=https://menu.makemeonline.in`, `HOSTING_PROVIDER=netlify`,
   `HOSTING_PLAN=free` and `NEXT_PUBLIC_DEPLOY_ENV=production`.
3. In Supabase → **Authentication** → **URL Configuration**, set the **Site URL** to
   `https://menu.makemeonline.in` and add `https://menu.makemeonline.in/**` to **Redirect URLs**.
4. If Razorpay is set up, point its webhook at
   `https://menu.makemeonline.in/api/payments/razorpay/webhook`.
5. Deploy.

Once `NEXT_PUBLIC_SITE_URL` is set, the old addresses (`fastmenu-app.netlify.app` and
`fast-menu-zeta.vercel.app`) forward their pages to it, keeping the path (`src/lib/old-hosts.ts`).
For the Vercel address, set the same `NEXT_PUBLIC_SITE_URL` in the Vercel project and redeploy; it
then serves only forwards, which keeps the QR codes in the promo video working.
