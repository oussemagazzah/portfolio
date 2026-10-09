-- Portfolio schema: public read-only content, admin-only writes.

-- ---------------------------------------------------------------------------
-- Admins: emails allowed to manage the portfolio
-- ---------------------------------------------------------------------------
create table public.admins (
  email text primary key
);

alter table public.admins enable row level security;
-- No policies: the table is only readable through is_admin() below.

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admins a
    where lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

grant execute on function public.is_admin() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Profile (single row)
-- ---------------------------------------------------------------------------
create table public.profile (
  id int primary key default 1 check (id = 1),
  name text not null default '',
  greeting text not null default 'Hello, I''m',
  roles text[] not null default '{}',
  hero_description text not null default '',
  about_title text not null default '',
  about_text text not null default '',
  avatar_url text,
  about_image_url text,
  resume_url text,
  email text,
  phone text,
  location text,
  github_url text,
  linkedin_url text,
  facebook_url text,
  twitter_url text,
  internships_count int not null default 0,
  projects_count int,
  projects_subtitle text not null default '',
  contact_subtitle text not null default '',
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Content tables
-- ---------------------------------------------------------------------------
create table public.skill_categories (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subtitle text not null default '',
  icon text not null default 'fas fa-code',
  skills text[] not null default '{}',
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  image_url text,
  tag text not null default '',
  tech text[] not null default '{}',
  github_url text,
  live_url text,
  featured boolean not null default false,
  published boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table public.experiences (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'work' check (kind in ('work', 'education')),
  title text not null,
  organization text not null default '',
  date_range text not null default '',
  description text not null default '',
  published boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table public.certifications (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  issuer text not null default '',
  image_url text,
  credential_url text,
  published boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 200),
  email text not null check (char_length(email) between 3 and 320),
  subject text check (char_length(subject) <= 300),
  message text not null check (char_length(message) between 1 and 5000),
  read boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------
alter table public.profile enable row level security;
alter table public.skill_categories enable row level security;
alter table public.projects enable row level security;
alter table public.experiences enable row level security;
alter table public.certifications enable row level security;
alter table public.messages enable row level security;

-- Public reads
create policy "profile is public" on public.profile
  for select using (true);
create policy "skills are public" on public.skill_categories
  for select using (true);
create policy "published projects are public" on public.projects
  for select using (published or public.is_admin());
create policy "published experiences are public" on public.experiences
  for select using (published or public.is_admin());
create policy "published certifications are public" on public.certifications
  for select using (published or public.is_admin());

-- Admin writes
create policy "admin manages profile" on public.profile
  for all using (public.is_admin()) with check (public.is_admin());
create policy "admin manages skills" on public.skill_categories
  for all using (public.is_admin()) with check (public.is_admin());
create policy "admin manages projects" on public.projects
  for all using (public.is_admin()) with check (public.is_admin());
create policy "admin manages experiences" on public.experiences
  for all using (public.is_admin()) with check (public.is_admin());
create policy "admin manages certifications" on public.certifications
  for all using (public.is_admin()) with check (public.is_admin());

-- Contact messages: anyone can send, only admin can read/update/delete
create policy "anyone can send a message" on public.messages
  for insert with check (read = false);
create policy "admin reads messages" on public.messages
  for select using (public.is_admin());
create policy "admin updates messages" on public.messages
  for update using (public.is_admin()) with check (public.is_admin());
create policy "admin deletes messages" on public.messages
  for delete using (public.is_admin());

-- ---------------------------------------------------------------------------
-- Storage bucket for uploaded images / resume
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('portfolio', 'portfolio', true)
on conflict (id) do nothing;

create policy "admin uploads files" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'portfolio' and public.is_admin());
create policy "admin updates files" on storage.objects
  for update to authenticated
  using (bucket_id = 'portfolio' and public.is_admin());
create policy "admin deletes files" on storage.objects
  for delete to authenticated
  using (bucket_id = 'portfolio' and public.is_admin());
