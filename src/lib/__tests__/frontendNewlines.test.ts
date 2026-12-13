import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();

function readComponent(relPath: string): string {
  return fs.readFileSync(path.join(root, relPath), 'utf8');
}

function assertMatchesHaveWhitespacePreLine(
  relPath: string,
  pattern: RegExp,
  expectedCount: number,
  label: string,
): void {
  const src = readComponent(relPath);
  const matches = [...src.matchAll(pattern)];

  assert.equal(
    matches.length,
    expectedCount,
    `${relPath} expected ${expectedCount} ${label} element(s), found ${matches.length}`,
  );

  for (const match of matches) {
    const attrs = match[1] ?? '';
    assert.match(
      attrs,
      /\bwhitespace-pre-line\b/,
      `${relPath} ${label} element is missing whitespace-pre-line`,
    );
  }
}

test('About.tsx preserves newlines on {bio} paragraph', () => {
  assertMatchesHaveWhitespacePreLine(
    'src/components/About.tsx',
    /<p\b([^>]*)>\s*\{bio\}\s*<\/p>/g,
    1,
    '<p>{bio}</p>',
  );
});

test('Background.tsx preserves newlines on both {exp.description} elements (slider + timeline)', () => {
  assertMatchesHaveWhitespacePreLine(
    'src/components/Background.tsx',
    /<(?:p|div)\b([^>]*)>\s*\{exp\.description\}\s*<\/(?:p|div)>/g,
    2,
    '{exp.description}',
  );
});

test('Work.tsx preserves newlines on {project.description} paragraph', () => {
  assertMatchesHaveWhitespacePreLine(
    'src/components/Work.tsx',
    /<p\b([^>]*)>\s*\{project\.description\}\s*<\/p>/g,
    1,
    '<p>{project.description}</p>',
  );
});

test('Contact.tsx preserves newlines on {subtitle} paragraph', () => {
  assertMatchesHaveWhitespacePreLine(
    'src/components/Contact.tsx',
    /<p\b([^>]*)>\s*\{subtitle\}\s*<\/p>/g,
    1,
    '<p>{subtitle}</p>',
  );
});

test('CustomSection.tsx preserves newlines on {body} paragraph', () => {
  assertMatchesHaveWhitespacePreLine(
    'src/components/CustomSection.tsx',
    /<p\b([^>]*)>\s*\{body\}\s*<\/p>/g,
    1,
    '<p>{body}</p>',
  );
});

test('DraftSections.tsx preserves newlines on {svc.description} and q.quote paragraphs', () => {
  assertMatchesHaveWhitespacePreLine(
    'src/components/DraftSections.tsx',
    /<p\b([^>]*)>\s*\{svc\.description\}\s*<\/p>/g,
    1,
    '<p>{svc.description}</p>',
  );
  assertMatchesHaveWhitespacePreLine(
    'src/components/DraftSections.tsx',
    /<p\b([^>]*)>[^<]*\{q\.quote\}[^<]*<\/p>/g,
    1,
    '<p>{q.quote}</p>',
  );
});
