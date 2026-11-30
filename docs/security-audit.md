# Portfolio Security Audit

- **Branch:** `draft/custom-sections-and-blog`
- **Audit date:** 2026-12-01
- **Scope:** Static review of the current working tree, including uncommitted changes
- **Limitations:** The live Supabase project was not accessed. Database findings depend on whether the local SQL policies match the deployed policies.

Findings are ordered from low to critical. Severity may increase if the portfolio contains confidential unpublished data or if public account registration is enabled.

## Low

### Public portfolio media can be listed and downloaded

The `portfolio-media` Storage policy grants anonymous users `SELECT` access to every object in the bucket. This may be intentional for portfolio images, but any private or accidentally uploaded file in the same bucket could be discovered and downloaded.

**Suggested fix**

- Keep only intentionally public assets in this bucket.
- Store private documents or admin-only uploads in a separate private bucket with authenticated, role-checked access.
- If anonymous listing is not required, remove anonymous object-list access while preserving public delivery for assets that should be downloadable.

Evidence: [storage policy](../supabase/migrations/20261130_storage_list_policy.sql#L8)

### Security migrations are excluded from Git

The repository ignores `supabase/`, and the local migrations are untracked. This makes the production security configuration difficult to review, reproduce, and keep in sync with the codebase.

**Suggested fix**

- Track security-relevant migrations in the repository or maintain an equivalent versioned source of truth.
- Deploy policy changes through reviewed migrations and verify that production has applied them.

Evidence: [.gitignore](../.gitignore#L7)

## Medium

### Anonymous users can read unpublished CMS data

The public read policies allow anonymous access to all `site_sections` rows, including `draft_settings`, and all `site_themes` rows, including draft themes. The theme data also stores draft and published settings together in a JSON field. If drafts contain content that should not yet be public, it can be retrieved through the Supabase API.

**Suggested fix**

- Keep draft content in admin-only tables or otherwise separate it from public content.
- Expose only published fields to anonymous clients, using a carefully secured public view or a server-side endpoint.
- Do not rely only on filtering for a live theme if that row still contains draft settings.

Evidence: [site sections policy](../supabase/migrations/20261125_create_site_sections.sql#L29), [site themes policy](../supabase/migrations/20261125_create_site_themes.sql#L20)

### Content Security Policy permits inline scripts

The current `script-src` includes `'unsafe-inline'`, weakening protection against script injection.

**Suggested fix**

- Remove `'unsafe-inline'` from `script-src` if the app and Vercel Insights work without it.
- If inline scripts are necessary, use a nonce- or hash-based policy rather than allowing all inline scripts.
- Retest the deployed site after tightening the policy.

Evidence: [Vercel headers](../vercel.json#L18)

## High

### Any authenticated account can manage CMS data and storage

The policies grant full management to the broad `authenticated` role with unconditional `USING (true)` and `WITH CHECK (true)` rules. The frontend's protected route checks only whether a session exists; it does not establish that the account is an administrator. If public sign-up is enabled, or any non-admin account exists, that account can modify CMS content and files.

**Suggested fix**

- Require an explicit administrator role in every write policy, derived from a server-controlled source such as a protected admin allowlist or trusted JWT claim.
- Apply the role check to all affected tables and Storage operations; do not rely on frontend route guards.
- Disable public sign-up if it is not required, and remove or revoke accounts that should not have CMS access.
- Verify the resulting policies against the deployed Supabase project.

Evidence: [site sections policy](../supabase/migrations/20261125_create_site_sections.sql#L33), [site themes policy](../supabase/migrations/20261125_create_site_themes.sql#L23), [blog posts policy](../supabase/migrations/20261130_create_blog_posts.sql#L40), [Storage policy](../supabase/migrations/20261130_storage_list_policy.sql#L14), [frontend route guard](../src/components/admin/ProtectedRoute.tsx#L23)

### CMS links can become stored `javascript:` URLs

The custom CTA uses a CMS-provided `ctaHref` directly as an anchor URL. Social and project links also use stored URLs without scheme validation. React 18.3.1 renders a `javascript:` URL unchanged. An attacker able to edit CMS content could plant a link that runs script in the portfolio's origin when a visitor clicks it.

**Suggested fix**

- Validate URLs both when saving CMS data and before rendering it.
- Permit only the protocols the site needs, such as `https:`, `http:`, `mailto:`, and `tel:`, plus safe same-origin relative links and fragments.
- Reject `javascript:`, `data:`, and protocol-relative URLs.
- Consider removing `'unsafe-inline'` from the CSP as an additional layer of protection.

Evidence: [CTA URL rendered directly](../src/components/CustomSection.tsx#L49), [social link rendered directly](../src/components/Contact.tsx#L162), [project URL rendered directly](../src/components/Work.tsx#L122), [CSP](../vercel.json#L18)

## Critical

No critical finding was identified in this static review.

## Initial verification note

At the time of the initial audit, the local Supabase migrations were ignored and untracked. They are tracked in the re-audit, but the live database's RLS and Storage policies still have not been verified.

## Re-audit after security fixes

- **Re-audit date:** 2026-12-01
- **Branch:** `draft/custom-sections-and-blog`
- **Scope:** Current branch commits and working-tree changes; static review only

The previous high-severity findings appear addressed in the repository: admin writes now use an admin allowlist, anonymous clients use published-data views, several link sinks use URL validation, the CSP no longer permits inline scripts, and Supabase migrations are tracked. These changes have not been verified against the live Supabase project.

### Low

#### Hidden theme sections still expose their published settings

The public theme view removes draft fields and only returns the live theme, but its JSON aggregation includes every section regardless of `is_visible`. Settings for sections hidden in the editor are therefore still retrievable from the public view.

**Suggested fix**

- Filter hidden elements out of the public theme aggregation, or omit their settings.
- Add a regression check that hidden sections are absent from public view results.

Evidence: [public CMS views migration](../supabase/migrations/20261201_public_cms_views.sql#L49)

#### Non-admin authenticated users can list portfolio media

Anonymous listing has been removed. However, the storage-tightening migration creates an object `SELECT` policy for all authenticated users without checking the admin allowlist. If applied after the admin RLS migration, it replaces the admin-only read policy. Because the bucket is public, direct asset downloads are already public; the remaining issue is object listing and metadata exposure to any authenticated account.

**Suggested fix**

- Require `public.is_admin()` in the listing policy, or remove the listing policy if only public URL delivery is needed.
- Ensure the final policy definition remains admin-restricted regardless of migration execution order.

Evidence: [storage-tightening migration](../supabase/migrations/20261201_tighten_storage_list_policy.sql#L11), [admin RLS migration](../supabase/migrations/20261201_admin_role_rls.sql#L118)

### Medium

#### Some CMS-controlled links still bypass URL validation

The custom CTA, social links, and project links now sanitize their URLs. The services CTA, certificate link, and resume link still render CMS-provided URLs directly. A malicious or compromised admin could publish a `javascript:` URL, which runs if a visitor clicks it.

**Suggested fix**

- Apply `sanitizeHref` before rendering these links.
- Use a safe fallback or omit the link when validation fails.
- Add coverage for these render paths, including `javascript:`, `data:`, and obfuscated schemes.

Evidence: [services CTA](../src/components/DraftSections.tsx#L128), [certificate link](../src/components/Certificates.tsx#L95), [resume link](../src/components/Navigation.tsx#L249)

### High and Critical

No new High or Critical findings were identified in this re-audit.

### Re-audit verification notes

- Focused security tests passed: 8 tests, 0 failures.
- `git diff --check` passed.
- Targeted ESLint reported two `no-explicit-any` errors in `Contact.tsx` and `Navigation.tsx`, plus a missing-dependency warning in `CustomizeSite.tsx`.
- Verify effective policies in the live database. In particular, check for legacy permissive RLS policies on `projects`, `social_links`, and `site_profile`; PostgreSQL permissive policies can combine with newer policies.

## Review of additional live-policy report

- **Review date:** 2026-12-01
- **Scope:** Checked the supplied policy report against tracked migrations, application queries, and the current branch. The live Supabase database was not queried.

### High — Legacy Storage write policies may bypass the admin allowlist

The branch contains an admin-only `FOR ALL` policy for `portfolio-media`, but no tracked migration drops the reported policies `Authenticated users can delete media`, `Authenticated users can update media`, or `Authenticated users can upload media`. If any of these still exist in the live database, they are permissive policies and can allow authenticated non-admins to modify or delete objects despite the admin-only policy.

**Suggested fix**

- Add `DROP POLICY IF EXISTS` statements for all three exact policy names on `storage.objects` in a tracked migration.
- Apply the migration, then rerun the live policy audit to confirm only the admin-checked write policy remains.

Evidence: [admin Storage policies](../supabase/migrations/20261201_admin_role_rls.sql#L123), [live RLS audit query](../supabase/verify_rls_policies.sql#L1)

### Medium — Inactive work-experience rows are publicly readable

The tracked public read policy uses `USING (true)`, so it includes rows where `is_active` is false. The table uses `is_active`; it does not define `is_published`. The UI filters inactive rows, but direct anonymous database queries are not restricted by that UI filter.

**Suggested fix**

- Replace the public read policy with one using `is_active = true`.
- Keep the separate admin policy so admins can still read and manage inactive rows.

Evidence: [work-experience schema and policy](../supabase/migrations/20261125_create_work_experiences.sql#L16), [repair policy](../supabase/migrations/20261125_fix_rls_work_experiences.sql#L21)

### Site profile — Requires live schema and data verification

The tracked branch has no `site_profile` table migration or public-read policy definition, so the reported live policy cannot be confirmed from source. The fields represented in the app (`headline`, `subheadline`, `bio`, profile image, and resume URL) appear intended for public display, but a broad table-level `SELECT` grant can expose additional columns not represented in the TypeScript interface.

**Suggested fix**

- Inspect the live table's columns and values and confirm each is meant to be public.
- If any column is private, revoke anonymous table-level access and expose only public fields through a safe view or column-level grants; update public components to query that surface.

Evidence: [SiteProfile type](../src/types/cms.ts#L1), [read-only live RLS audit query](../supabase/verify_rls_policies.sql#L24)

### Verification

- The focused security tests passed: 12 tests, 0 failures.
- The live policies must still be checked by running [verify_rls_policies.sql](../supabase/verify_rls_policies.sql) in the Supabase SQL Editor or `psql`; this review did not connect to production.
