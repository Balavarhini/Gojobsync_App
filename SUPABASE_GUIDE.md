# How the job-seeker app fetches data from Supabase

## 1. What your project actually does (important)

I searched the whole repo: **there is no `supabase-js` and no Supabase keys anywhere.**
Supabase is only the **PostgreSQL host**. Next.js talks to it through **Prisma**:

```
prisma/schema.prisma  →  datasource db { url = env("DATABASE_URL"), directUrl = env("DIRECT_URL") }
lib/db.ts             →  new PrismaClient()
```

Also: login is **your own** system (`CandidateAccount` table, bcrypt hashes, your own JWT via
`signCandidateToken`) — it is **not** Supabase Auth. And there are no `@@map` names, so the
Supabase tables are named exactly like the Prisma models, with capitals and quotes:
`"JobRequirement"`, `"Client"`, `"CandidateAccount"`, `"CandidateApplication"`, `"CandidateSavedJob"`, `"CandidateMessage"`.

## 2. Recommended architecture (this is what the app uses)

```
Android app  ──HTTPS + Bearer JWT──▶  your Next.js site (/api/mobile/*)  ──Prisma──▶  Supabase Postgres
```

The phone never touches Supabase directly. So you **fetch Supabase data by calling your own API**.

Why not call Supabase straight from the phone?
1. Apply is not a simple insert. `POST /applications` also creates the CRM `Candidate` row, runs HR round-robin assignment, sends WhatsApp + email. A direct insert would skip all of that.
2. Your auth is custom, so Supabase Row Level Security can't tell who a logged-in candidate is.
3. `CandidateAccount` holds password hashes and phone numbers. Anything the phone can query, an attacker can query too.

### Step-by-step

**A. Get the Supabase connection values** (you probably already have them on Vercel)
Supabase dashboard → your project → **Connect** (or Project Settings → Database):
- `DATABASE_URL` → *Transaction pooler* string (port **6543**), append `?pgbouncer=true&connection_limit=1` for serverless.
- `DIRECT_URL` → *Direct / session* string (port **5432**), used by `prisma db push`.

These go in **Vercel → Project → Settings → Environment Variables** (never in the app).

**B. Set the secrets that sign candidate tokens**
Also add `CANDIDATE_JWT_SECRET` (a long random string, e.g. `openssl rand -base64 48`).
`lib/auth.ts` falls back to a hard-coded default if this is missing — anyone who reads the code could then forge a login token. Make sure it is set in production.

**C. Add the mobile routes to the Next.js repo**
Copy the `backend-patch/` folder contents into the repo root (it only *adds* files, nothing is overwritten):
```
lib/mobileBridge.ts
app/api/mobile/auth/login/route.ts      POST  → { token, candidate }
app/api/mobile/jobs/route.ts            GET   ?q= &location= &page= &limit=     (public)
app/api/mobile/jobs/[id]/route.ts       GET                                      (public)
app/api/mobile/me/route.ts              GET / PUT  (profile)
app/api/mobile/saved/route.ts           GET / POST / DELETE
app/api/mobile/applications/route.ts    GET / POST / DELETE (withdraw)
app/api/mobile/messages/route.ts        GET / POST
```
Commit → Vercel redeploys.

**D. Test from a terminal** (replace the domain)
```bash
curl "https://YOUR-DOMAIN/api/mobile/jobs?q=react&limit=3"

curl -X POST https://YOUR-DOMAIN/api/mobile/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"you@example.com","password":"secret"}'
# → {"token":"eyJ...","candidate":{...}}

curl https://YOUR-DOMAIN/api/mobile/saved -H "Authorization: Bearer eyJ..."
```

**E. How the app calls it** (`lib/api.ts`)
```ts
const jobs = await api('/api/mobile/jobs?q=react&page=1');          // public
await api('/api/mobile/auth/login', { method:'POST', body:{ email, password }}); // stores token in SecureStore
const apps = await api('/api/mobile/applications');                 // sends Authorization: Bearer <token>
```
The token is kept in `expo-secure-store` (Android Keystore), not in plain storage.

## 3. Optional: read public jobs directly from Supabase (no Next.js)

Only worth it for **read-only public data** (job list). Everything user-specific should stay on the API.

**3.1 Create a view that exposes only safe columns** (Supabase → SQL Editor):
```sql
create or replace view public.public_jobs as
select j.id,
       j.title,
       j.location,
       j."salaryRange" as salary_range,
       j.experience,
       j.skills,
       j."createdAt"   as created_at,
       c."companyName" as company_name,
       c.industry
from "JobRequirement" j
join "Client" c on c.id = j."clientId"
where j.status = 'open';

grant select on public.public_jobs to anon;
```
It deliberately leaves out `hrEmail / hrPhone / hrWhatsapp` (you sell those as a paid HR-contact package) and the client's contact details.
(Supabase's linter may flag a view as "SECURITY DEFINER" — that is intended here because the view whitelists columns.)

**3.2 Install and call it**
```bash
npx expo install @supabase/supabase-js react-native-url-polyfill
```
```ts
// lib/supabase.ts
import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
export const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL!,        // Project Settings → API → Project URL
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!    // Project Settings → API → anon / publishable key
);

// usage
const { data, error } = await supabase
  .from('public_jobs')
  .select('*')
  .ilike('title', '%react%')
  .order('created_at', { ascending: false })
  .range(0, 19);
```
The **anon** key is meant to ship in an app. The **service_role** key (or DB password) must **never** be put in the app.

## 4. Security checklist — please read before publishing the app

1. **Turn on RLS for every table.** Supabase auto-exposes all `public` tables through its REST API. If RLS is off, anyone with your project URL + anon key can read `"CandidateAccount"` (hashed passwords, phones) directly. Find offenders:
   ```sql
   select tablename from pg_tables where schemaname='public' and rowsecurity = false;
   ```
   Enable with `alter table "CandidateAccount" enable row level security;` (repeat per table, no policies = no anon access).
   Prisma connects as the `postgres` owner role, which bypasses RLS, so your website keeps working — but test on a staging project first.
2. **Older routes trust a client-supplied id.** `/api/candidate-auth/saved-jobs`, `/messages`, and `GET /applications` take `candidateAccountId` from the URL with no token check, so anyone who guesses an id can read another person's saved jobs/messages. `DELETE /applications/[id]` has no owner check either. The new `/api/mobile/*` routes take the id from the verified JWT instead. Consider switching the website to them too.
3. `GET /api/candidate-auth/saved-jobs` returns the whole `client` row and HR contact fields — another reason the app uses its own `/api/mobile/saved` with a column whitelist.
4. Add rate limiting to login (`lib/rate-limit.ts` already exists in your repo).
5. Passwords are `bcrypt` — good. Legacy plaintext rows get upgraded on login; consider forcing a reset for any account that hasn't logged in recently.
