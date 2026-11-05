import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('the Endorsed signature box shows on the Call Report report view only, not on the form', () => {
  const form = read('src/sections/admin/call-report/endorsement-declaration-card.tsx');
  assert.doesNotMatch(form, /Recorded automatically when this officer opened/);
  assert.doesNotMatch(form, /label="Account Officer"/);
  assert.match(form, /DECLARATION_PARAGRAPHS\.map/);
  const report = read('src/sections/admin/call-report/call-report-result-modal.tsx');
  assert.match(report, /Recorded automatically when this officer opened the Call Report step\./);
  assert.match(report, /label="Account Officer" value=\{accountOfficer\}/);
  assert.match(report, /label="Approved By"/);
});
