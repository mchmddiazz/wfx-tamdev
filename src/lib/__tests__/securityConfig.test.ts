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
