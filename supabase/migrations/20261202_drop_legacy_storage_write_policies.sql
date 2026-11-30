-- ============================================================
-- Migration: Drop legacy unconditional storage write policies
-- These three policies pre-date the is_admin() allowlist and bypass
-- the admin check via PostgreSQL's PERMISSIVE OR-combination rule.
-- The "Authenticated manage portfolio-media objects" FOR ALL policy
-- (created in 20261201_admin_role_rls.sql) already covers all DML
-- with the correct is_admin() guard — these are safe to drop.
-- ============================================================

drop policy if exists "Authenticated users can delete media" on storage.objects;
drop policy if exists "Authenticated users can update media" on storage.objects;
drop policy if exists "Authenticated users can upload media" on storage.objects;
