# Portfolio — Next.js + Supabase

Personal portfolio with an admin dashboard at **`/admin`** for managing projects, experience,
certifications, skills, profile details, and contact-form messages — no code edits needed.

- **Next.js 16** (App Router, server actions). The public page is statically rendered and
  refreshed instantly whenever you save something in the admin.
- **Supabase** for the database, admin login, and image / resume uploads (Storage).
- If Supabase isn't configured, the site still renders using the content in `lib/seed.ts`.

## 1. Create the Supabase project

1. Create a project at [supabase.com](https://supabase.com).
2. **SQL Editor** → run [`supabase/migrations/20261009000000_init.sql`](supabase/migrations/20261009000000_init.sql)
   (tables, row-level security, storage bucket).
3. **SQL Editor** → run [`supabase/migrations/20261010000000_cv.sql`](supabase/migrations/20261010000000_cv.sql)
   (CV builder; safe to re-run).
4. **SQL Editor** → run [`supabase/seed.sql`](supabase/seed.sql) (your current content + makes
   `oussema.gazzeh@proton.me` the admin).
   To use a different admin email: `node scripts/gen-seed.ts you@example.com`, then run the file.
5. **Authentication → Users → Add user** → create a user with the admin email and a strong password
   (tick *Auto confirm user*).
6. **Authentication → Sign In / Providers** → turn **off** "Allow new users to sign up".
   (Even if someone signs up, only emails in the `admins` table can change anything — this is
   enforced by the database, not just the UI.)

Or with the CLI: `supabase link --project-ref <ref>` then `supabase db push` and run the seed.

## 2. Configure environment variables

Copy `.env.example` to `.env.local` and fill in the values from **Project Settings → API**:

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
```

On Vercel, add the same two variables under **Settings → Environment Variables**.
Optionally set `NEXT_PUBLIC_SITE_URL` (used for social-share previews).

## 3. Run

```bash
npm install
npm run dev
```

Open http://localhost:3000 for the site and http://localhost:3000/admin to manage it.

## Admin features

| Section        | What you can do                                                                 |
| -------------- | ------------------------------------------------------------------------------- |
| Dashboard      | Counts, quick-add buttons, latest messages                                      |
| Profile        | Name, rotating hero titles, intro, about text, photos, resume PDF, contact, socials, stats |
| Projects       | Add / edit / delete, upload cover image, tech tags, GitHub + demo links, featured flag, hide/show, reorder |
| Experience     | Work and education timeline entries, hide/show, reorder                         |
| Certifications | Badge upload, issuer, credential link, hide/show, reorder                        |
| Skills         | Skill groups with icon picker and skill chips, reorder                          |
| CV Builder     | Multiple CV versions (main + tailored per job), live A4/Letter preview with page breaks, 4 templates incl. a plain ATS one, fonts/colors/margins/spacing, section order & titles, per-CV item selection and rewrites, ATS score with fixes, job-description keyword matcher, PDF and plain-text export, optional public `/cv` page |
| Messages       | Inbox for the contact form — reply by email, mark read, delete                  |

## Project layout

```
app/(site)/        public portfolio page, contact-form action, site CSS
app/admin/         login, dashboard and CRUD pages, server actions, admin CSS
components/site/   portfolio sections, navbar, animations
components/admin/  list, form, tag input and upload components
lib/               Supabase clients, data loading, admin schema, seed content
supabase/          SQL migration and seed
proxy.ts           refreshes the auth session and guards /admin
```
