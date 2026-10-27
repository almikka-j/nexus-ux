import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('routes and Request menu expose a separate Credit Scoring Approvals queue', () => {
  const paths = read('src/routes/paths.ts');
  const nav = read('src/layouts/admin/config-nav-admin.tsx');
  assert.match(paths, /creditScoringApprovals:\s*'\/admin\/credit-scoring-approvals'/);
  assert.match(paths, /creditScoringApprovalDetail:\s*\(\) => '\/admin\/credit-scoring-approvals\/current'/);
  assert.match(nav, /title: 'Report Approvals'[^]*title: 'Credit Scoring Approvals'/);
});

test('approvals queue is pending-only and has the required columns', () => {
  const list = read('src/sections/admin/credit-scoring/credit-scoring-approvals-view.tsx');
  assert.match(list, /approvalStatus === 'pending-approval'/);
  assert.match(list, /submittedSnapshot/);
  for (const label of ['Applicant', 'Application No.', 'Submitted On', 'Total Score', 'Final Classification', 'Recommendation', 'Status']) assert.match(list, new RegExp(label.replace('.', '\\.')));
  assert.match(list, /For Approval/);
  assert.match(list, /creditScoringApprovalDetail\(\)/);
  assert.doesNotMatch(list, /fillCreditScoringSample|submitCreditScoringForApproval/);
});

test('approval detail renders only the submitted snapshot and has no decision controls', () => {
  const detail = read('src/sections/admin/credit-scoring/credit-scoring-approval-detail-view.tsx');
  assert.match(detail, /submittedSnapshot/);
  assert.match(detail, /<CreditScoringReport/);
  assert.match(detail, /Request Not Found/);
  assert.doesNotMatch(detail, />Approve<|>Decline</);
});

test('authenticated list and current detail routes exist', () => {
  for (const path of ['src/app/admin/credit-scoring-approvals/layout.tsx', 'src/app/admin/credit-scoring-approvals/page.tsx', 'src/app/admin/credit-scoring-approvals/current/page.tsx']) assert.equal(existsSync(new URL(`../${path}`, import.meta.url)), true);
});
