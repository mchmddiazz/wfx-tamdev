-- ============================================================
-- Migration: blog_posts table (Blog CMS)
-- Run in Supabase Dashboard > SQL Editor
-- ============================================================

create table public.blog_posts (
  id              uuid primary key default gen_random_uuid(),
  slug            text not null unique,
  title           text not null,
  excerpt         text not null default '',
  content         text[] not null default '{}',
  tags            text[] not null default '{}',
  read_time       text not null default '3 min read',
  author          text not null default 'Mochamad Dhias Ath-Thariq',
  cover_image_url text,
  seo_title       text,
  seo_description text,
  is_published    boolean not null default false,
  published_at    timestamptz,
  created_at      timestamptz default now(),
  updated_at      timestamptz default now()
);

alter table public.blog_posts enable row level security;

grant select on public.blog_posts to anon, authenticated;
grant insert, update, delete on public.blog_posts to authenticated;

-- Anyone can read published posts
create policy "Public read published blog_posts"
  on public.blog_posts for select to anon, authenticated
  using (is_published = true);

-- Authenticated users can read all (including drafts)
create policy "Admin read all blog_posts"
  on public.blog_posts for select to authenticated
  using (true);

-- Authenticated users can manage all posts
create policy "Admin manage blog_posts"
  on public.blog_posts for all to authenticated
  using (true) with check (true);
