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
