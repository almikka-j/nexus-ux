import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../src/sections/admin/${path}`, import.meta.url), 'utf8');

test('Call Report approval header shows the call report details', () => {
  const view = read('call-report-approval-bundle-view.tsx');
  for (const label of ['Interaction Type', 'Identity Status', 'Call Disposition', 'Requested By', 'Submitted On']) {
    assert.match(view, new RegExp(`label: '${label.replace('.', '\\.')}'`), label);
  }
  assert.doesNotMatch(view, /fontSize: 15, fontWeight: 800/);
});

test('Call Report approval ends with a Your Decision card', () => {
  const view = read('call-report-approval-bundle-view.tsx');
  assert.match(view, /<AdminDecisionCard\s+title="Your Decision"/);
  assert.match(view, /label: 'Approve Call Report'/);
  assert.match(view, /label: 'Decline'/);
});

test('Appraisal approval shows each bundle report in its own titled card', () => {
  const view = read('appraisal-approver-bundle-view.tsx');
  assert.match(view, /Appraisal Report · \{getAppraisalNumber\(bundle\.tctGroupIds\)\}/);
  assert.match(view, /Review the full appraisal report below before deciding\./);
  assert.match(view, /<AppraisalReportView bundleId=\{bundle\.id\}/);
  // An unsubmitted bundle explains itself instead of rendering nothing.
  assert.match(view, /<AdminNotice tone="info">\s*Report not submitted yet\./);
});

test('Appraisal approval header and decision use the shared components', () => {
  const view = read('appraisal-approver-bundle-view.tsx');
  for (const label of ['Appraisal No.', 'Properties', 'Appraiser', 'Requested By', 'Submitted On']) {
    assert.match(view, new RegExp(`label: '${label.replace('.', '\\.')}'`), label);
  }
  assert.match(view, /<AdminDecisionCard\s+title="Your Decision"/);
  assert.match(view, /<AdminTableEmptyState/);
  // Approve/Decline only once every bundle's report has been submitted.
  assert.match(view, /const canDecide = isPending && allReportsSubmitted && !justApproved;/);
  assert.doesNotMatch(view, /^function FactChip/m);
});

test('every report approval detail page uses the same header card', () => {
  for (const file of [
    'call-report-approval-bundle-view.tsx',
    'appraisal-approver-bundle-view.tsx',
    'financial-report-approval-view.tsx',
    'credit-scoring/credit-scoring-approval-detail-view.tsx',
  ]) {
    const view = read(file);
    assert.match(view, /<AdminApprovalHeaderCard/, file);
    // The financial report approval is wide so its multi-period report fits.
    assert.match(view, file === 'financial-report-approval-view.tsx' ? /maxWidth="xl"/ : /maxWidth="md"/, file);
    assert.match(view, /Back to Report Approvals/, file);
  }
});

test('the appraisal report sits inside its approval card without a nested card', () => {
  const approver = read('appraisal-approver-bundle-view.tsx');
  assert.match(approver, /<AppraisalReportView bundleId=\{bundle\.id\} tctNumbers=\{bundleTctNumbers\} embedded \/>/);
  const view = read('appraisal/appraisal-report-view.tsx');
  assert.match(view, /embedded = false/);
  // Every kind's outer shell switches off when embedded.
  assert.equal((view.match(/<Box sx=\{embedded \? undefined : adminCardSx\}>/g) ?? []).length, 4);
  assert.doesNotMatch(view, /<Box sx=\{adminCardSx\}>/);
});

test('every approval header card uses the same original report icon', () => {
  for (const file of [
    'call-report-approval-bundle-view.tsx',
    'appraisal-approver-bundle-view.tsx',
    'financial-report-approval-view.tsx',
    'credit-scoring/credit-scoring-approval-detail-view.tsx',
  ]) {
    assert.doesNotMatch(read(file), /<AdminApprovalHeaderCard\s+icon=/, file);
  }
  const cards = readFileSync(new URL('../src/components/admin-ui/admin-cards.tsx', import.meta.url), 'utf8');
  assert.match(cards, /icon = 'solar:document-text-bold-duotone'/);
});
