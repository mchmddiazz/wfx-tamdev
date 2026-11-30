-- ============================================================
-- Migration: Remove anonymous storage object listing on portfolio-media
-- Direct public asset delivery relies on the portfolio-media bucket
-- being public = true (served via /storage/v1/object/public/portfolio-media/...);
-- private admin uploads belong in a separate public = false bucket.
-- ============================================================

drop policy if exists "Public read portfolio-media objects" on storage.objects;
drop policy if exists "Authenticated read portfolio-media objects" on storage.objects;

do $$
begin
  if to_regprocedure('public.is_admin()') is not null then
    execute $policy$
      create policy "Authenticated read portfolio-media objects"
        on storage.objects for select
        to authenticated
        using (bucket_id = 'portfolio-media' and public.is_admin())
    $policy$;
  else
    execute $policy$
      create policy "Authenticated read portfolio-media objects"
        on storage.objects for select
        to authenticated
        using (false)
    $policy$;
  end if;
end $$;
