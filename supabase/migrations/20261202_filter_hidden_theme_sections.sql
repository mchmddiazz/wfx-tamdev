-- ============================================================
-- Migration: Filter hidden sections out of public_site_themes view
-- ============================================================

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

grant select on public.public_site_themes to anon, authenticated;
