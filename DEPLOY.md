# Deploying Teeter (GitHub → Vercel + Supabase)

About 20 minutes, once. You do the account steps; nothing secret ever goes into the repo.

## 1. GitHub
Done: the code is in the private repo `danilmotylov-pixel/teeter`. Pushing to `main` redeploys.

## 2. Supabase (database)
Teeter keeps everything in its own schema, `teeter`, so it can live inside a project you already
have (the free plan allows 2 projects) without touching that app's tables.
1. Open the project you want to share (or a new one; pick the region closest to your players).
2. **SQL Editor** → paste all of `supabase/migrations/20261212000000_init.sql` → Run.
3. **Project Settings → Data API → Exposed schemas**: add `teeter` and save
   (only the server's secret key can read or write it; the public keys get no access).
4. **Database → Extensions** → enable `pg_cron` (if it isn't already), then in the SQL Editor run once:
   `select cron.schedule('teeter-purge', '0 4 * * *', 'select teeter.purge_old()');`
   (deletes data older than 12 months, as the privacy page promises).
5. **Project Settings → API Keys**: copy the **Project URL** and the **secret / service_role key**.
   The secret key is server-only: it goes in Vercel only, never in the code.

Free projects pause after about a week with no traffic. Once the game is live it stays awake; during testing, un-pause it from the dashboard.

## 3. Vercel (hosting + API)
1. **Add New → Project** → import the GitHub repo. The framework (Vite) is detected; `vercel.json` sets the build.
2. **Settings → Environment Variables** (Production + Preview):
   - `SUPABASE_URL` = the Project URL
   - `SUPABASE_SERVICE_ROLE_KEY` = the secret key
   - optional `VITE_SITE_URL` = `https://your-domain` (for link previews; defaults to the Vercel domain)
3. **Analytics** tab → enable Web Analytics (cookie-free page views).
4. Deploy. Every push to `main` redeploys in about a minute.
5. Domain: **Settings → Domains**.

## 4. Smoke test after the first deploy
- Open the site on your phone and play the climb to the end.
- Supabase **Table Editor** (schema `teeter`) **→ runs**: your row is there with the height the server computed.
- `https://YOUR-SITE/api/day/<today's sheet number>` answers `{"enough": false}` (until 20 players).
- Paste the link into a chat app: the blueprint preview card appears.
- `events` fills with `title`, `start`, `stage`, `end`; `reports` gets a row when you use "Fact looks wrong?".

## Day to day
- `npm run calendar` shows the next 30 days of climbs (rules, items, true order): check before they go live.
- `npm run calendar -- --stats` checks a long stretch for repeats.
- A wrong fact: fix it in `src/content/data/<category>.ts`, then `npm test` and `npm run build:api`, commit and push.
  The tests prove every puzzle is still fair. Runs started before the fix are told "stale" instead of being misjudged.
- Reports: Supabase **Table Editor** (schema `teeter`) **→ reports**, set `resolved` when done.

## Before going public
- Put a contact email in `public/privacy.html` (search for `TODO(owner)`).
- If you live in Germany or Austria, you also need an Impressum page (name and address).
