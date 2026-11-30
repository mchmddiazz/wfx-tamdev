-- ============================================================
-- Migration: Add editor fields to existing blog_posts table
-- Run in Supabase Dashboard > SQL Editor
-- ============================================================

alter table public.blog_posts
  add column if not exists author text not null default 'Mochamad Dhias Ath-Thariq',
  add column if not exists cover_image_url text,
  add column if not exists seo_title text,
  add column if not exists seo_description text;

-- Refresh PostgREST schema cache
notify pgrst, 'reload schema';
