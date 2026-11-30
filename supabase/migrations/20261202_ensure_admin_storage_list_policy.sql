-- ============================================================
-- Migration: Ensure admin-only storage listing policy on portfolio-media
-- Repairs any database where 20261201_tighten_storage_list_policy.sql ran
-- after 20261201_admin_role_rls.sql before the order-independent guard.
-- ============================================================

drop policy if exists "Authenticated read portfolio-media objects" on storage.objects;
create policy "Authenticated read portfolio-media objects"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'portfolio-media' and public.is_admin());
