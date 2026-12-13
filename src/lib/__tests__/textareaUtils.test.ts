import test from 'node:test';
import assert from 'node:assert/strict';
import { handleTextareaNewlineKeyDown } from '../textareaUtils.ts';

function makeEvent(overrides: Partial<Parameters<typeof handleTextareaNewlineKeyDown>[0]> = {}) {
  let stopped = false;
  let prevented = false;
  const event = {
    key: 'Enter',
    shiftKey: false,
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    stopPropagation: () => {
      stopped = true;
    },
    preventDefault: () => {
      prevented = true;
    },
    ...overrides,
  };
  return {
    event,
    wasStopped: () => stopped,
    wasPrevented: () => prevented,
  };
}

test('Enter calls stopPropagation without preventDefault', () => {
  const { event, wasStopped, wasPrevented } = makeEvent({ key: 'Enter', shiftKey: false });
  handleTextareaNewlineKeyDown(event);
  assert.equal(wasStopped(), true);
  assert.equal(wasPrevented(), false);
});

test('Shift+Enter calls stopPropagation without preventDefault', () => {
  const { event, wasStopped, wasPrevented } = makeEvent({ key: 'Enter', shiftKey: true });
  handleTextareaNewlineKeyDown(event);
  assert.equal(wasStopped(), true);
  assert.equal(wasPrevented(), false);
});

test('Ctrl+Enter, Meta+Enter, and Escape do not call stopPropagation', () => {
  for (const overrides of [
    { key: 'Enter', ctrlKey: true },
    { key: 'Enter', metaKey: true },
    { key: 'Enter', altKey: true },
    { key: 'Escape' },
  ]) {
    const { event, wasStopped } = makeEvent(overrides);
    handleTextareaNewlineKeyDown(event);
    assert.equal(wasStopped(), false);
  }
});
