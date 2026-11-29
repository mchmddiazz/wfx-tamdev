# Progress Notes (`draft/custom-sections-and-blog`)

Last updated: 2026-11-30

## Completed
- **Custom Sections**: `stats`, `services`, `tech_stack`, `testimonials`, `blog_preview` registered in `SECTION_REGISTRY` and wired in `SectionRenderer.tsx`.
- **Blog Public Pages**:
  - `/blog` (`BlogList.tsx`): Responsive 3-column card grid synced with Supabase `blog_posts` (`is_published = true`), tag filtering, and `aspect-[16/10]` cover image cards.
  - `/blog/:slug` (`BlogDetail.tsx`): Full article view synced with Supabase `blog_posts`, rendering cover image, author, auto-calculated read time, tags, and inline markdown images (`![alt](url)`).
  - Homepage `BlogPreviewSection` (`DraftSections.tsx`): Synced with latest 3 published posts from Supabase with matching cover cards.
- **Shared Portfolio Navigation & Loader**:
  - `PublicChrome` (`App.tsx`) renders `Navigation`, `ScrollProgress`, and `Copyright` across `/`, `/blog`, and `/blog/:slug`.
  - `Navigation.tsx` uses a `MutationObserver` + `IntersectionObserver` so lazy-loaded homepage sections sync with the sidebar on scroll, and routes back to `/#<section>` when clicked from `/blog`.
  - `Loading.tsx` displays the `Tamdev*` typing loader on initial load (`normal`) and public route transitions (`fast`).
- **Admin CMS (`/admin/blog` & `/admin/files`)**:
  - `ManageBlogPosts.tsx`: Shopify-style index table with search, visibility filter (`All`, `Visible`, `Hidden`), bulk actions (`Set visible`, `Set hidden`, `Delete`), and **Import draft data**.
  - `BlogPostEditor.tsx`: Shopify-style 2-column full-page editor (`/admin/blog/new`, `/admin/blog/:id`) with `View` and `More actions` (`Copy post URL`, `Delete blog post`), formatting toolbar with **Insert image**, collapsible **Excerpt** & **Search engine listing** (SEO title, meta description, `/blog/` slug), **Visibility**, **Image** upload/browse, **Organization** (`Author`, `Tags`), and automatic `read_time` calculation (200 wpm).
  - `ManageFiles.tsx` (`/admin/files`) & `FilePickerModal.tsx`: Mini file manager listing all uploaded files in Supabase `portfolio-media` storage across folders (`blog`, `projects`, `profile`, `logos`, `certificates`, `resume`) with upload, folder filter, search, copy URL, and delete.

## Supabase Migrations (`supabase/migrations/`)
- `20261130_create_blog_posts.sql` — Initial `blog_posts` table + RLS policies.
- `20261130_add_blog_post_fields.sql` — Adds `author`, `cover_image_url`, `seo_title`, `seo_description` + reloads PostgREST schema cache.
