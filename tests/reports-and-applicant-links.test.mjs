import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('Reports live in the Application Profile: a list in the side panel, each report on its own with the blue report header', () => {
  const nav = read('src/layouts/admin/config-nav-admin.tsx');
  const view = read('src/sections/admin/reports/reports-view.tsx');
  // Moved out of the nav's ⋯ menu (2026-12-28).
  assert.doesNotMatch(nav, /title: 'Reports'/);
  assert.match(read('src/sections/admin/application-profile/application-profile-view.tsx'), /<ReportsDialog /);
  assert.match(view, /<ResultPageHeader title=\{report\.label\}[^>]*hideBack action=\{close\}/);
  assert.doesNotMatch(view, /<TextField/);
  for (const label of ['Full Application', 'Initial Credit Checking Result', 'Credit Investigation Report', 'Call Report', 'Credit Approval', 'Processing Slip', 'Amortization Schedule', 'Promissory Note', 'Disclosure Statement']) {
    assert.ok(view.includes(`label: '${label}'`), label);
  }
});

test('List tables: the name opens the Applicant Profile, the loan number the Application Profile', () => {
  const cell = read('src/sections/admin/live-applicant-cell.tsx');
  assert.match(cell, /paths\.admin\.applicantProfile\(id\)/);
  assert.match(cell, /paths\.admin\.applicationProfile\(id\)/);
  for (const file of [
    'src/sections/admin/report-approvals-view.tsx',
    'src/sections/admin/reviews-approval/memorandum-approvals-view.tsx',
    'src/sections/admin/appraisal-appraiser-view.tsx',
    'src/sections/admin/loan-availment/loan-availment-list-view.tsx',
    'src/sections/admin/amortization-schedule/amortization-list-view.tsx',
    'src/sections/admin/pn-disclosure/pn-disclosure-list-view.tsx',
  ]) {
    assert.match(read(file), /<LiveApplicantCell name=/, file);
  }
});

test('Reports always have content: preview providers (never saved) fill each blank step with sample data', () => {
  const view = read('src/sections/admin/reports/reports-view.tsx');
  const filler = read('src/sections/admin/reports/reports-sample-filler.tsx');
  const admin = read('src/auth/admin-context.tsx');
  const registration = read('src/auth/registration-context.tsx');
  assert.match(view, /<RegistrationProvider preview>\s*<AdminProvider preview>\s*<ReportsSampleFiller \/>/);
  assert.doesNotMatch(view, /No live application/);
  // Preview never writes the live application back to storage.
  assert.match(admin, /if \(!hydrated \|\| preview\) return;\s*window\.localStorage\.setItem/);
  assert.match(registration, /if \(!hydrated \|\| preview\) return;\s*window\.localStorage\.setItem/);
  for (const fill of ['loadSample(SAMPLE_APPLICATION)', 'fillFinancialEvaluationGaps()', 'fillCreditScoringSample()', 'fillCreditApprovalSample(', 'fillLoanAvailmentSample(', 'fillAmortizationSample(', 'fillPnDisclosureSample(']) {
    assert.ok(filler.includes(fill), fill);
  }
});
