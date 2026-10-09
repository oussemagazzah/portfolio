-- CV builder: multiple CV versions (e.g. one tailored per job application).
-- Experience, projects, skills and certifications are reused from the portfolio tables.
-- Safe to run more than once, and upgrades the earlier single-row `cv_settings` table if present.

create table if not exists public.cvs (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'My CV',
  settings jsonb not null default '{}'::jsonb,
  -- The one CV shown at /cv on the public site.
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists cvs_one_public on public.cvs (is_public) where is_public;

alter table public.cvs enable row level security;

drop policy if exists "public cv is readable" on public.cvs;
create policy "public cv is readable" on public.cvs
  for select using (is_public or public.is_admin());

drop policy if exists "admin manages cvs" on public.cvs;
create policy "admin manages cvs" on public.cvs
  for all using (public.is_admin()) with check (public.is_admin());

-- Carry over settings from the earlier single-CV version, then drop it.
do $$
begin
  if to_regclass('public.cv_settings') is not null then
    insert into public.cvs (name, settings, is_public)
    select 'Main CV', settings, coalesce((settings ->> 'published')::boolean, false)
    from public.cv_settings
    where not exists (select 1 from public.cvs);
    drop table public.cv_settings;
  end if;
end $$;

-- Start with one CV.
insert into public.cvs (name)
select 'Main CV'
where not exists (select 1 from public.cvs);
