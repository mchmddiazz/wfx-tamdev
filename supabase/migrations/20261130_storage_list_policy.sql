-- ============================================================
-- Migration: Ensure Supabase Storage SELECT/INSERT/DELETE policies
-- for portfolio-media so .list(), .upload(), and .remove() work
-- Run in Supabase Dashboard > SQL Editor
-- ============================================================

drop policy if exists "Public read portfolio-media objects" on storage.objects;
create policy "Public read portfolio-media objects"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'portfolio-media');

drop policy if exists "Authenticated manage portfolio-media objects" on storage.objects;
create policy "Authenticated manage portfolio-media objects"
  on storage.objects for all
  to authenticated
  using (bucket_id = 'portfolio-media')
  with check (bucket_id = 'portfolio-media');
