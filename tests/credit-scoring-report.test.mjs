import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const base = 'src/sections/admin/credit-scoring/';

test('shared report renders the complete frozen scoring record without form controls', () => {
  const report = read(`${base}credit-scoring-report.tsx`);
  assert.match(report, /CreditScoringReportSnapshot/);
  assert.match(report, /profileOriginal/);
  assert.match(report, /CREDIT_SCORING_FACTORS\.map/);
  assert.match(report, /evidenceBasis/);
  assert.match(report, /Total Score/);
  assert.match(report, /Preliminary Risk Grade/);
  assert.match(report, /Aggregate Exposure/);
  assert.match(report, /Actual LTV/);
  assert.match(report, /Mandatory Red Flag/);
  assert.match(report, /Risk \/ Policy Overlay/);
  assert.match(report, /Suggested/);
  assert.match(report, /Attested/);
  assert.match(report, /submittedAt/);
  assert.doesNotMatch(report, /<TextField|<Select|<Button/);
});

test('preview dialog and bottom preview card use the live draft and computed result', () => {
  const dialog = read(`${base}credit-scoring-preview-dialog.tsx`);
  const view = read(`${base}credit-scoring-view.tsx`);
  assert.match(dialog, /maxWidth="lg"/);
  assert.match(dialog, /CreditScoringReport/);
  assert.match(view, /Preview Credit Scoring/);
  assert.match(view, /CreditScoringPreviewDialog/);
  assert.match(view, /report=\{\{ draft, computed \}\}/);
});
