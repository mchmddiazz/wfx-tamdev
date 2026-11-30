-- ============================================================
-- Migration: Remove anonymous storage object listing on portfolio-media
-- Direct public asset delivery relies on the portfolio-media bucket
-- being public = true (served via /storage/v1/object/public/portfolio-media/...);
-- private admin uploads belong in a separate public = false bucket.
-- ============================================================

drop policy if exists "Public read portfolio-media objects" on storage.objects;
drop policy if exists "Authenticated read portfolio-media objects" on storage.objects;

create policy "Authenticated read portfolio-media objects" on storage.objects for select to authenticated using (bucket_id = 'portfolio-media');
