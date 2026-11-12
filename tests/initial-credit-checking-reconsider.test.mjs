import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('Sales Reject at Initial Credit Checking records it and returns to the listing as Failed', () => {
  const icc = read('src/sections/admin/initial-credit-checking-view.tsx');
  const reject = icc.slice(icc.indexOf('const confirmReasonDialog'), icc.indexOf('const closeReconsider'));
  assert.match(reject, /decision: 'rejected'/);
  assert.match(reject, /addDecisionHistory\(\{ kind: 'sales-reject'/);
  assert.match(reject, /router\.push\(paths\.admin\.accountSolicitation\)/);
  assert.doesNotMatch(reject, /paths\.admin\.reconsideration/);
  const list = read('src/sections/admin/application-list-view.tsx');
  assert.match(list, /label="Failed Initial Credit Checking"/);
});

test('a Failed application is reconsidered with remarks and proof files, then proceeds to the Call Report', () => {
  const icc = read('src/sections/admin/initial-credit-checking-view.tsx');
  assert.match(icc, /label: 'Reconsider & Proceed to Call Report'/);
  assert.match(icc, /disabled=\{!reconsiderRemarks\.trim\(\) \|\| !reconsiderFiles\.length\}/);
  const confirm = icc.slice(icc.indexOf('const confirmReconsider'), icc.indexOf('const handleAddNote'));
  assert.match(confirm, /addDecisionHistory\(\{ kind: 'reconsideration'[^}]*remarks, files \}\)/);
  assert.match(confirm, /handleApprove\(\)/);
});

test('the remarks and proof files show in the Decision History on the details card, profile and Call Report Approval', () => {
  assert.match(read('src/sections/admin/application-details-card.tsx'), /<AdminDecisionHistory items=\{review\.decisionHistory\} \/>/);
  assert.match(read('src/sections/admin/applicant-profile-view.tsx'), /<AdminDecisionHistory items=\{isLive \? review\.decisionHistory : sampleEntry\?\.history \?\? \[\]\} \/>/);
  assert.match(read('src/sections/admin/call-report-approval-bundle-view.tsx'), /<AdminDecisionHistory items=\{review\.decisionHistory\} \/>/);
  const history = read('src/components/admin-ui/admin-decision-history.tsx');
  assert.match(history, /Proof files/);
  assert.match(history, /onClick=\{\(\) => openFile\(file\)\}/);
});

test('samples include a Failed Initial Credit Checking and a reconsidered application with proof files', () => {
  const samples = read('src/sections/admin/sample-applications.ts');
  assert.match(samples, /statusOverride: \{ label: 'Failed Initial Credit Checking', tone: 'error' \}/);
  assert.match(samples, /kind: 'reconsideration'[\s\S]*certificate-of-full-payment/);
});

test('a Failed sample row opens its Initial Credit Checking report with the Sales Reject and Reconsideration', () => {
  const list = read('src/sections/admin/application-list-view.tsx');
  assert.match(list, /row\.step === 'creditChecking'\s*\? paths\.admin\.creditCheckingResult\(sampleId\)/);
  const view = read('src/sections/admin/credit-checking-result-view.tsx');
  assert.match(view, /SAMPLE_APPLICATIONS\.find/);
  assert.match(view, /<CreditCheckingResultContent hideHeader sample=\{sample\} \/>/);
  const report = read('src/sections/admin/call-report/credit-checking-result-modal.tsx');
  assert.match(report, /Failed Initial Credit Checking — Sales Reject/);
  assert.match(report, /<NumberedSectionHeader>Sales Reject &amp; Reconsideration<\/NumberedSectionHeader>/);
  assert.match(report, /<AdminDecisionHistory items=\{review\.decisionHistory\} \/>/);
});
