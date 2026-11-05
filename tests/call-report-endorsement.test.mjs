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
  // Same sign-off pattern as the other reports (AdminSignOff), not a green box.
  assert.match(report, /<AdminSignOff/);
  assert.match(report, /label: 'Endorsed by',\s*name: accountOfficer/);
  assert.match(report, /label: 'Approved by'/);
  assert.doesNotMatch(report, /Recorded automatically when this officer opened/);
  assert.doesNotMatch(report, /function SignatureField/);
});
