-- ============================================================
-- Migration: Enforce explicit admin role allowlist in RLS
-- ============================================================

-- 1. Admin allowlist table (managed only via service role / SQL Editor)
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

revoke all on public.admin_users from anon;
revoke all on public.admin_users from authenticated;
grant select on public.admin_users to authenticated;

drop policy if exists "Users read own admin_users row" on public.admin_users;
create policy "Users read own admin_users row"
  on public.admin_users for select
  to authenticated
  using (user_id = auth.uid());

-- 2. Helper function for RLS policies
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = auth.uid()
  );
$$;

-- 3. Tighten public.site_sections
drop policy if exists "Admin manage site_sections" on public.site_sections;
create policy "Admin manage site_sections"
  on public.site_sections for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 4. Tighten public.site_themes
drop policy if exists "Admin manage site_themes" on public.site_themes;
create policy "Admin manage site_themes"
  on public.site_themes for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 5. Tighten public.blog_posts (read-all and manage)
drop policy if exists "Admin read all blog_posts" on public.blog_posts;
create policy "Admin read all blog_posts"
  on public.blog_posts for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Admin manage blog_posts" on public.blog_posts;
create policy "Admin manage blog_posts"
  on public.blog_posts for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 6. Tighten public.work_experiences
drop policy if exists "Authenticated full access" on public.work_experiences;
drop policy if exists "Authenticated insert" on public.work_experiences;
drop policy if exists "Authenticated update" on public.work_experiences;
drop policy if exists "Authenticated delete" on public.work_experiences;
drop policy if exists "Admin manage work_experiences" on public.work_experiences;
create policy "Admin manage work_experiences"
  on public.work_experiences for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 7. Tighten public.projects
drop policy if exists "Authenticated full access" on public.projects;
drop policy if exists "Authenticated insert" on public.projects;
drop policy if exists "Authenticated update" on public.projects;
drop policy if exists "Authenticated delete" on public.projects;
drop policy if exists "Admin manage projects" on public.projects;
create policy "Admin manage projects"
  on public.projects for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 8. Tighten public.social_links
drop policy if exists "Authenticated full access" on public.social_links;
drop policy if exists "Authenticated insert" on public.social_links;
drop policy if exists "Authenticated update" on public.social_links;
drop policy if exists "Authenticated delete" on public.social_links;
drop policy if exists "Admin manage social_links" on public.social_links;
create policy "Admin manage social_links"
  on public.social_links for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 9. Tighten public.site_profile
drop policy if exists "Authenticated full access" on public.site_profile;
drop policy if exists "Authenticated insert" on public.site_profile;
drop policy if exists "Authenticated update" on public.site_profile;
drop policy if exists "Authenticated delete" on public.site_profile;
drop policy if exists "Admin manage site_profile" on public.site_profile;
create policy "Admin manage site_profile"
  on public.site_profile for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 10. Tighten storage.objects policies for portfolio-media
drop policy if exists "Authenticated read portfolio-media objects" on storage.objects;
create policy "Authenticated read portfolio-media objects"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'portfolio-media' and public.is_admin());

drop policy if exists "Authenticated manage portfolio-media objects" on storage.objects;
create policy "Authenticated manage portfolio-media objects"
  on storage.objects for all
  to authenticated
  using (bucket_id = 'portfolio-media' and public.is_admin())
  with check (bucket_id = 'portfolio-media' and public.is_admin());
