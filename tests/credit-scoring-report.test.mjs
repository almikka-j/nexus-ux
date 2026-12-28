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
  assert.match(dialog, /<ReportPreviewDialog/);
  assert.match(dialog, /CreditScoringReport/);
  assert.match(view, /Preview Credit Scoring/);
  assert.match(view, /CreditScoringPreviewDialog/);
  assert.match(view, /report=\{\{ draft, computed \}\}/);
});

test('preview follows the shared report-result visual language', () => {
  const report = read(`${base}credit-scoring-report.tsx`);
  const dialog = read(`${base}credit-scoring-preview-dialog.tsx`);
  assert.match(report, /import \{[^}]*\bFieldTable\b[^}]*\bFieldTableRow\b[^}]*\} from 'src\/components\/admin-ui'/);
  assert.match(report, /function SectionHeader/);
  assert.match(report, /bgcolor: '#EEF1FE'/);
  assert.doesNotMatch(report, /adminCardSx/);
  // The shared report preview (blue header, Close only) — 2026-12-29.
  assert.match(dialog, /from '\.\.\/report-preview-dialog'/);
  assert.doesNotMatch(dialog, /bgcolor: '#F6F7FA'/);
});

test('preview section titles do not show ordering numbers', () => {
  const report = read(`${base}credit-scoring-report.tsx`);
  assert.match(report, /title="Application Profile"/);
  assert.match(report, /title="Mandatory Red Flag \/ Hard-Stop Screening"/);
  assert.match(report, /title="Objective 100-Point Score Summary"/);
  assert.match(report, /title="Risk \/ Policy Overlay"/);
  assert.match(report, /title="Residual Risk & Final Classification"/);
  assert.doesNotMatch(report, /title="[1-5]\. /);
});

test('mandatory red-flag descriptions receive most of the report row width', () => {
  const report = read(`${base}credit-scoring-report.tsx`);
  const fieldTable = read('src/components/admin-ui/report-field.tsx');
  assert.match(fieldTable, /labelWidth/);
  assert.match(report, /labelWidth=\{\{ sm: '68%', md: '76%' \}\}/);
});
