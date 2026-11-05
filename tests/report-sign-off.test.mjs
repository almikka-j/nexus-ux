import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

// Every report closes with the shared sign-off (AdminSignOff, via
// AdminReportSignOff), dated "Nov 5, 2026 · 09:05 AM" with formatSignOffDate.
const REPORTS = [
  ['Initial Credit Checking', 'src/sections/admin/call-report/credit-checking-result-modal.tsx', ["label: 'Prepared by'"]],
  ['CI Report', 'src/sections/admin/credit-investigation/ci-report-preview.tsx', ["label: 'Investigated by'"]],
  ['Appraisal Report', 'src/sections/admin/appraisal/appraisal-report-result-view.tsx', ["label: 'Appraised by'", "label: 'Reviewed by'"]],
  ['Financial Statement', 'src/sections/admin/financial-statement-report.tsx', ["label: 'Prepared by'", "label: 'Noted by'"]],
  ['Financial Highlights', 'src/sections/admin/financial-highlights-report.tsx', ["label: 'Prepared by'", "label: 'Noted by'"]],
  ['Cash Flow', 'src/sections/admin/cash-flow-statement-card.tsx', ["label: 'Prepared by'", "label: 'Noted by'"]],
  ['Credit Scoring', 'src/sections/admin/credit-scoring/credit-scoring-report.tsx', ["label: 'Prepared by'", "label: 'Approved by'"]],
];

for (const [name, file, labels] of REPORTS) {
  test(`${name} closes with the shared sign-off`, () => {
    const source = read(file);
    assert.match(source, /<AdminReportSignOff/);
    assert.match(source, /formatSignOffDate\(/);
    for (const label of labels) assert.ok(source.includes(label), label);
    // No hand-built Prepared by / Noted by boxes left.
    assert.doesNotMatch(source, />\s*Prepared by\s*</);
    assert.doesNotMatch(source, />\s*Noted by\s*</);
  });
}

test('Call Report and Credit Approval sign-offs carry the same date format', () => {
  assert.match(read('src/sections/admin/call-report/call-report-result-modal.tsx'), /formatSignOffDate\(/);
  assert.match(read('src/sections/admin/credit-approval/credit-approval-report-content.tsx'), /formatSignOffDate\(/);
});
