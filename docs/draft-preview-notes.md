# Draft Preview Notes (`draft/custom-sections-and-blog`)

> **Handoff note for model/session continuity:** This branch implements a **draft preview** of new portfolio custom sections and a blog (`/blog`, `/blog/:slug`) using local static data so it can be previewed immediately without touching production Supabase tables or `vercel.json`.

## Preview URLs (dev server: `npm run dev`)
- `/?draft=1` — Portfolio home page forced to render `DEFAULT_SECTIONS` (includes `stats`, `services`, `tech_stack`, `testimonials`, and `blog_preview` even when a live Supabase theme exists).
- `/blog` — Blog post listing with tag filter.
- `/blog/:slug` — Blog post detail view.

## Files Added / Modified
- `src/data/blogPosts.ts` — Static draft posts (`shortcut: static draft data; replace with Supabase blog_posts query when graduating from draft`).
- `src/components/DraftSections.tsx` — `StatsSection`, `ServicesSection`, `TechStackSection`, `TestimonialsSection`, `BlogPreviewSection`.
- `src/pages/BlogList.tsx` & `src/pages/BlogDetail.tsx` — Public blog list & detail pages.
- `src/types/cms.ts`, `src/lib/sectionRegistry.ts`, `src/components/SectionRenderer.tsx` — Registered new section types (`stats`, `services`, `tech_stack`, `testimonials`, `blog_preview`).
- `src/App.tsx` — Added `?draft=1` preview support and `/blog`, `/blog/:slug` routes.

## Next Steps to Graduate to Production
1. Create `blog_posts` table + RLS in Supabase (`supabase/`).
2. Replace `src/data/blogPosts.ts` reads in `BlogList`, `BlogDetail`, and `BlogPreviewSection` with Supabase queries.
3. Add `/admin/blog` CMS editor route under `AdminLayout` if you want to write posts from the admin panel.
4. Enable desired sections in your live `site_themes` via `/admin/customize/editor`.
