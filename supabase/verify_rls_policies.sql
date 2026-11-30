-- ============================================================================
-- Read-only RLS policy audit for live Supabase database
-- ============================================================================
-- Run in the Supabase SQL Editor (or psql) to inspect all effective policies
-- across CMS tables and storage.objects.
--
-- How to spot legacy permissive policies:
--   PostgreSQL combines PERMISSIVE policies with OR, so a single leftover
--   permissive policy can bypass stricter public.is_admin() policies.
--   Inspect rows where permissive = 'PERMISSIVE' and qual = 'true' or
--   with_check = 'true' (especially on write commands INSERT/UPDATE/DELETE/ALL
--   for `authenticated` or `public` roles on `projects`, `social_links`,
--   `site_profile`, and `storage.objects`). Any unexpected `true` policy on
--   mutations or admin-only reads should be dropped via migration.
-- ============================================================================

select
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
from pg_policies
where schemaname in ('public', 'storage')
  and tablename in (
    'site_sections',
    'site_themes',
    'blog_posts',
    'work_experiences',
    'projects',
    'social_links',
    'site_profile',
    'admin_users',
    'objects'
  )
order by schemaname, tablename, policyname;
