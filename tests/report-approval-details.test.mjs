import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../src/sections/admin/${path}`, import.meta.url), 'utf8');

test('Call Report approval header shows the call report details', () => {
  const view = read('call-report-approval-bundle-view.tsx');
  assert.match(view, /<AdminFactChipRow>/);
  for (const label of ['Interaction Type', 'Identity Status', 'Call Disposition', 'Requested By', 'Submitted On']) {
    assert.match(view, new RegExp(`<AdminFactChip label="${label}"`), label);
  }
  assert.match(view, /adminTypographySx\.cardTitle/);
  assert.doesNotMatch(view, /fontSize: 15, fontWeight: 800/);
});

test('Call Report approval ends with a Your Decision card', () => {
  const view = read('call-report-approval-bundle-view.tsx');
  assert.match(view, /<AdminDecisionCard\s+title="Your Decision"/);
  assert.match(view, /label: 'Approve Call Report'/);
  assert.match(view, /label: 'Decline'/);
});
