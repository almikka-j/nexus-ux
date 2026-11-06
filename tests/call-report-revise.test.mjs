import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('Call Report decision has Submit for Approval, Revise and Sales Reject', () => {
  const page = read('src/sections/admin/call-report-view.tsx');
  assert.match(page, /label: 'Submit for Approval'/);
  assert.match(page, /label: 'Revise'/);
  assert.match(page, /label: 'Sales Reject', tone: 'destructive'/);
});

test('Revise sends the application back to Initial Credit Checking as For Revision', () => {
  const page = read('src/sections/admin/call-report-view.tsx');
  const confirm = page.slice(page.indexOf('const confirmRevise'), page.indexOf('const handleContinueToRequirementChecklist'));
  assert.match(confirm, /callReportApprovalStatus: 'for-revision'/);
  assert.match(confirm, /revisionReason: reason/);
  assert.match(confirm, /setCreditChecking\(\{ decision: 'pending' \}\)/);
  assert.match(confirm, /paths\.admin\.creditChecking/);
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
