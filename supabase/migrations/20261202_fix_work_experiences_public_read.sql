-- ============================================================
-- Migration: Restrict work_experiences public read to active rows only
-- The previous policy used USING (true), exposing all rows (including
-- inactive/hidden entries) to anonymous users. The table uses is_active
-- as its visibility flag, not is_published.
-- ============================================================

drop policy if exists "Public read work_experiences" on public.work_experiences;

create policy "Public read work_experiences"
  on public.work_experiences for select
  to anon, authenticated
  using (is_active = true);

-- Admin retains full access via the separate "Admin manage work_experiences"
-- FOR ALL policy with is_admin() check (20261201_admin_role_rls.sql).
