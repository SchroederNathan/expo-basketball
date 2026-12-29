import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paneLayout } from './pane-layout';

test('the folded cover, flat inner display and tablet use Lob’s width rules', () => {
  assert.deepEqual(paneLayout({ width: 466, height: 678 }), { kind: 'single' });
  assert.deepEqual(paneLayout({ width: 951, height: 669 }), { kind: 'columns', size: 399, gap: 0 });
  assert.deepEqual(paneLayout({ width: 1366, height: 1024 }), { kind: 'columns', size: 540, gap: 0 });
});

test('a book fold changes the columns without a window resize', () => {
  const frame = { width: 951, height: 669 };
  const division = { x: 467, y: 0, width: 17, height: 669 };
  assert.deepEqual(paneLayout({ ...frame, division }), { kind: 'columns', size: 467, gap: 17 });
});

test('a horizontal fold splits a narrow window into rows only while active', () => {
  const frame = { width: 669, height: 951 };
  const division = { x: 0, y: 462, width: 669, height: 27 };
  assert.deepEqual(paneLayout({ ...frame, division }), { kind: 'rows', size: 462, gap: 27 });
  assert.deepEqual(paneLayout(frame), { kind: 'single' });
});

test('a region outside the window does not create an empty pane', () => {
  const division = { x: -10, y: 0, width: 16, height: 678 };
  assert.deepEqual(paneLayout({ width: 466, height: 678, division }), { kind: 'single' });
});
