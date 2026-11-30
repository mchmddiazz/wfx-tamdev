-- ============================================================
-- Migration: Restrict anon access to draft CMS data via public views
-- ============================================================

-- 1. Revoke anonymous SELECT on base CMS tables and drop public read policies
revoke select on public.site_sections from anon;
revoke select on public.site_themes from anon;

drop policy if exists "Public read site_sections" on public.site_sections;
drop policy if exists "Public read site_themes" on public.site_themes;

-- 2. Public-only view for site_sections (published_settings only, visible sections only)
create or replace view public.public_site_sections
with (security_invoker = false) as
select
  id,
  type,
  nav_label,
  anchor_id,
  show_in_nav,
  is_visible,
  sort_order,
  published_settings,
  updated_at
from public.site_sections
where is_visible = true;

-- 3. Public-only view for site_themes (live theme only, draft_settings & has_unpublished_changes stripped)
create or replace view public.public_site_themes
with (security_invoker = false) as
select
  t.id,
  t.name,
  t.is_live,
  coalesce(
    (
      select jsonb_agg(
        jsonb_build_object(
          'id', elem->'id',
          'type', elem->'type',
          'nav_label', elem->'nav_label',
          'anchor_id', elem->'anchor_id',
          'show_in_nav', elem->'show_in_nav',
          'is_visible', elem->'is_visible',
          'sort_order', elem->'sort_order',
          'published_settings', coalesce(elem->'published_settings', '{}'::jsonb)
        )
      )
      from jsonb_array_elements(t.sections) as elem
      where coalesce((elem->>'is_visible')::boolean, true) = true
    ),
    '[]'::jsonb
  ) as sections,
  t.created_at,
  t.updated_at
from public.site_themes t
where t.is_live = true;

-- 4. Grant SELECT on public views to anon and authenticated
grant select on public.public_site_sections, public.public_site_themes to anon, authenticated;
