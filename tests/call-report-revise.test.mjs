import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('Call Report keeps Submit for Approval + Sales Reject; Revise lives on the Call Report Approval', () => {
  const page = read('src/sections/admin/call-report-view.tsx');
  assert.match(page, /label: 'Submit for Approval'/);
  assert.match(page, /label: 'Sales Reject'/);
  assert.doesNotMatch(page, /label: 'Revise'/);
  const approval = read('src/sections/admin/call-report-approval-bundle-view.tsx');
  assert.match(approval, /label: 'Approve Call Report'/);
  assert.match(approval, /label: 'Revise'/);
  assert.match(approval, /label: 'Decline', tone: 'destructive'/);
});

test('Revise on the approval sends the application back to Initial Credit Checking as For Revision', () => {
  const approval = read('src/sections/admin/call-report-approval-bundle-view.tsx');
  const confirm = approval.slice(approval.indexOf('const confirmRevise'), approval.indexOf('const closeDecline'));
  assert.match(confirm, /callReportApprovalStatus: 'for-revision'/);
  assert.match(confirm, /revisionReason: reason/);
  assert.match(confirm, /setCreditChecking\(\{ decision: 'pending' \}\)/);
  const list = read('src/sections/admin/application-list-view.tsx');
  assert.match(list, /row\.step === 'creditChecking' && forRevision/);
  assert.match(list, /label="For Revision"/);
});

test('proceeding again after a revision needs a justification with a file and remarks', () => {
  const icc = read('src/sections/admin/initial-credit-checking-view.tsx');
  assert.match(icc, /const needsJustification = forRevision \|\| creditChecking\.bureauFindingStatus === 'negative'/);
  assert.match(icc, /disabled=\{!justificationDraft\.trim\(\) \|\| \(forRevision && !justificationFile\)\}/);
  assert.match(icc, /if \(forRevision\) setCallReport\(\{ callReportApprovalStatus: 'not-submitted' \}\)/);
});
