import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();

test('public portfolio pages query public_site_themes and public_site_sections', () => {
  const appSrc = fs.readFileSync(path.join(root, 'src/App.tsx'), 'utf8');
  const blogListSrc = fs.readFileSync(path.join(root, 'src/pages/BlogList.tsx'), 'utf8');
  assert.match(appSrc, /\.from\(['"]public_site_themes['"]\)/);
  assert.match(appSrc, /\.from\(['"]public_site_sections['"]\)/);
  assert.match(blogListSrc, /\.from\(['"]public_site_themes['"]\)/);
  assert.match(blogListSrc, /\.from\(['"]public_site_sections['"]\)/);
});

test('vercel.json CSP script-src does not allow unsafe-inline', () => {
  const vercel = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
  const headers = vercel.headers?.[0]?.headers ?? [];
  const csp = headers.find((h: { key: string; value: string }) => h.key === 'Content-Security-Policy');
  assert.ok(csp, 'Content-Security-Policy header must exist');
  const scriptSrc = csp.value.split(';').find((d: string) => d.trim().startsWith('script-src'));
  assert.ok(scriptSrc, 'script-src directive must exist');
  assert.equal(scriptSrc.includes("'unsafe-inline'"), false);
  assert.match(scriptSrc, /https:\/\/va\.vercel-scripts\.com/);
});

test('public_site_themes view filters out hidden sections', () => {
  const migrationSql = fs.readFileSync(
    path.join(root, 'supabase/migrations/20261202_filter_hidden_theme_sections.sql'),
    'utf8',
  );
  assert.match(migrationSql, /create or replace view public\.public_site_themes/i);
  assert.match(migrationSql, /is_visible/);
  assert.match(migrationSql, /where\s+coalesce\(\(elem->>'is_visible'\)::boolean,\s*true\)\s*=\s*true/i);
});

test('storage listing policy enforces public.is_admin() regardless of migration order', () => {
  const tightenSql = fs.readFileSync(
    path.join(root, 'supabase/migrations/20261201_tighten_storage_list_policy.sql'),
    'utf8',
  );
  const ensureSql = fs.readFileSync(
    path.join(root, 'supabase/migrations/20261202_ensure_admin_storage_list_policy.sql'),
    'utf8',
  );
  assert.equal(
    /using\s*\(\s*bucket_id\s*=\s*'portfolio-media'\s*\)\s*;/i.test(tightenSql),
    false,
    '20261201_tighten_storage_list_policy.sql must not grant non-admin authenticated listing',
  );
  assert.match(tightenSql, /public\.is_admin\(\)/);
  assert.match(ensureSql, /drop policy if exists "Authenticated read portfolio-media objects" on storage\.objects/i);
  assert.match(ensureSql, /bucket_id = 'portfolio-media' and public\.is_admin\(\)/i);
});

test('DraftSections, Certificates, and Navigation sanitize CMS-controlled URLs', () => {
  for (const relPath of [
    'src/components/DraftSections.tsx',
    'src/components/Certificates.tsx',
    'src/components/Navigation.tsx',
  ]) {
    const src = fs.readFileSync(path.join(root, relPath), 'utf8');
    assert.match(src, /sanitizeHref\(/, `${relPath} must call sanitizeHref`);
  }
});
