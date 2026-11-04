import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const exists = (path) => existsSync(new URL(`../${path}`, import.meta.url));

// Credit Scoring approval lives inside Report Approvals
// (docs/165-request-report-approvals.md) — no separate list page or menu entry.

test('Credit Scoring approval is a Report Approvals kind, not its own menu entry', () => {
  const paths = read('src/routes/paths.ts');
  const nav = read('src/layouts/admin/config-nav-admin.tsx');
  assert.match(paths, /kind: 'call-report' \| 'appraisal' \| 'credit-scoring' \| 'credit-approval' \| 'financial-report'/);
  assert.doesNotMatch(paths, /creditScoringApprovals|creditScoringApprovalDetail/);
  assert.doesNotMatch(nav, /Credit Scoring Approvals/);
  assert.equal(exists('src/app/admin/credit-scoring-approvals'), false);
  assert.equal(exists('src/sections/admin/credit-scoring/credit-scoring-approvals-view.tsx'), false);
});

test('Report Approvals lists a Credit Scoring row that opens its detail', () => {
  const list = read('src/sections/admin/report-approvals-view.tsx');
  assert.match(list, /APPROVAL_STATUS_COPY\[creditScoringApprovalStatus\]/);
  assert.match(list, /submittedSnapshot/);
  assert.match(list, /label="Credit Scoring"/);
  assert.match(list, /reportApprovalsDetail\('credit-scoring'\)/);
  const kindPage = read('src/app/admin/report-approvals/[kind]/page.tsx');
  assert.match(kindPage, /params\.kind === 'credit-scoring'/);
  assert.match(kindPage, /<CreditScoringApprovalDetailView \/>/);
});

test('approval detail matches the other approval pages: report card, then Your Decision', () => {
  const detail = read('src/sections/admin/credit-scoring/credit-scoring-approval-detail-view.tsx');
  assert.match(detail, /submittedSnapshot/);
  assert.match(detail, /Request not found/);
  assert.match(detail, /paths\.admin\.reportApprovals\b/);
  assert.match(detail, /<Box sx=\{adminCardSx\}>[\s\S]*Credit Scoring Report[\s\S]*<CreditScoringReport report=\{submittedSnapshot\} \/>[\s\S]*<\/Box>/);
  assert.match(detail, /<AdminDecisionCard[\s\S]*title="Your Decision"/);
  assert.match(detail, /approveCreditScoring\(APPROVER_NAME\)/);
  assert.match(detail, /declineCreditScoring\(/);
  assert.match(detail, /status=\{statusCopy\}/);
});

test('the Appraisal - Request status page is removed', () => {
  assert.doesNotMatch(read('src/routes/paths.ts'), /appraisalRequest/);
  assert.doesNotMatch(read('src/layouts/admin/config-nav-admin.tsx'), /Appraisal - Request/);
  assert.equal(exists('src/app/admin/appraisal-request'), false);
  assert.equal(exists('src/sections/admin/appraisal-request-view.tsx'), false);
});

// Report Approvals always lists every approval type for the live
// application; only the status varies (feedback: list pages always show the
// live row, never gated behind one status).
test('Report Approvals always lists all three approval types with a status', () => {
  const list = read('src/sections/admin/report-approvals-view.tsx');
  assert.doesNotMatch(list, /\{showAppraisalRow &&|\{showCreditScoringRow &&/);
  assert.match(list, /APPRAISAL_ROW_STATUS_COPY/);
  for (const label of ['Not Submitted', 'For Approval', 'Approved', 'Declined']) assert.match(list, new RegExp(`label: '${label}'`));
});
