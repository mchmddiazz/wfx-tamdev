import test from 'node:test';
import assert from 'node:assert/strict';
import { isSafeHref, sanitizeHref } from '../urlSafety.ts';

test('allows https, http, mailto, tel, fragment, and single-slash relative paths', () => {
  for (const url of [
    'https://example.com/work',
    'http://localhost:5173/blog',
    'mailto:hi@example.com',
    'tel:+628123456789',
    '#contact',
    '/blog/my-post',
  ]) {
    assert.equal(isSafeHref(url), true, url);
    assert.equal(sanitizeHref(url), url, url);
  }
});

test('rejects javascript, data, vbscript, obfuscated schemes, and protocol-relative URLs', () => {
  for (const bad of [
    'javascript:alert(1)',
    '  JaVaScRiPt:alert(1)',
    'java\nscript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'vbscript:msgbox(1)',
    '//evil.example/phish',
    '',
    '   ',
    null,
    undefined,
  ]) {
    assert.equal(isSafeHref(bad), false);
    assert.equal(sanitizeHref(bad, { fallback: '#contact' }), '#contact');
  }
});

test('respects allowHash and allowRelative options', () => {
  assert.equal(isSafeHref('#contact', { allowHash: false }), false);
  assert.equal(isSafeHref('/blog/my-post', { allowRelative: false }), false);
  assert.equal(
    sanitizeHref('#contact', { allowHash: false, fallback: '#' }),
    '#',
  );
  assert.equal(
    sanitizeHref('/blog/my-post', { allowRelative: false, fallback: '' }),
    '',
  );
  assert.equal(
    isSafeHref('https://example.com', { allowHash: false, allowRelative: false }),
    true,
  );
});

test('sanitizes services CTA, certificate URL, and resume URL sinks against XSS payloads', () => {
  const payloads = [
    'javascript:alert(1)',
    '  JaVaScRiPt:alert(1)',
    'java\nscript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
  ];
  for (const bad of payloads) {
    assert.equal(sanitizeHref(bad, { fallback: '#contact' }), '#contact');
    assert.equal(
      sanitizeHref(bad, { allowHash: false, allowRelative: false, fallback: '' }),
      '',
    );
    assert.equal(
      sanitizeHref(bad, { allowHash: false, fallback: '' }) || '/assets/resume.pdf',
      '/assets/resume.pdf',
    );
  }
});
