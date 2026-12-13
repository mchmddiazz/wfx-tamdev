import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();

const TARGET_FILES = [
  { relPath: 'src/pages/admin/CustomizeSite.tsx', expectedTextareas: 1 },
  { relPath: 'src/components/admin/BlockListEditor.tsx', expectedTextareas: 4 },
];

test('CustomizeSite and BlockListEditor import handleTextareaNewlineKeyDown from ../../lib/textareaUtils', () => {
  for (const { relPath } of TARGET_FILES) {
    const src = fs.readFileSync(path.join(root, relPath), 'utf8');
    assert.match(
      src,
      /import\s*\{[^}]*\bhandleTextareaNewlineKeyDown\b[^}]*\}\s*from\s*['"]\.\.\/\.\.\/lib\/textareaUtils['"]/,
      `${relPath} must import handleTextareaNewlineKeyDown from ../../lib/textareaUtils`,
    );
  }
});

test('Every <textarea> in CustomizeSite and BlockListEditor wires handleTextareaNewlineKeyDown and whitespace-pre-wrap', () => {
  for (const { relPath, expectedTextareas } of TARGET_FILES) {
    const src = fs.readFileSync(path.join(root, relPath), 'utf8');
    const textareaTags = src.match(/<textarea\b/g) ?? [];
    const wiredHandlers = src.match(/onKeyDown=\{handleTextareaNewlineKeyDown\}/g) ?? [];
    const textareaBlocks = src.match(/<textarea\b[\s\S]*?\/>/g) ?? [];

    assert.equal(
      textareaTags.length,
      expectedTextareas,
      `${relPath} expected ${expectedTextareas} <textarea> element(s), found ${textareaTags.length}`,
    );
    assert.equal(
      wiredHandlers.length,
      textareaTags.length,
      `${relPath} must wire onKeyDown={handleTextareaNewlineKeyDown} on every <textarea>`,
    );
    assert.equal(
      textareaBlocks.length,
      textareaTags.length,
      `${relPath} expected every <textarea> to be a self-closing JSX block`,
    );

    for (const block of textareaBlocks) {
      assert.match(
        block,
        /onKeyDown=\{handleTextareaNewlineKeyDown\}/,
        `${relPath} <textarea> block missing onKeyDown={handleTextareaNewlineKeyDown}`,
      );
      assert.match(
        block,
        /whitespace-pre-wrap/,
        `${relPath} <textarea> block missing whitespace-pre-wrap`,
      );
    }
  }
});
