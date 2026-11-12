import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('Sales Reject at Initial Credit Checking records it and returns to the listing as Failed', () => {
  const icc = read('src/sections/admin/initial-credit-checking-view.tsx');
  const reject = icc.slice(icc.indexOf('const confirmReasonDialog'), icc.indexOf('const handleAddNote'));
  assert.match(reject, /decision: 'rejected'/);
  assert.match(reject, /addDecisionHistory\(\{ kind: 'sales-reject'/);
  assert.match(reject, /router\.push\(paths\.admin\.accountSolicitation\)/);
  assert.doesNotMatch(reject, /paths\.admin\.reconsideration/);
  const list = read('src/sections/admin/application-list-view.tsx');
  assert.match(list, /label="Failed Initial Credit Checking"/);
});

test('a Failed application opens Reconsideration; Proceed to Call Report asks for remarks and supporting files', () => {
  const list = read('src/sections/admin/application-list-view.tsx');
  assert.match(list, /row\.step === 'creditChecking' && failedCreditChecking\) \{\s*router\.push\(paths\.admin\.reconsideration/);
  assert.match(list, /isFailedSample\(sample\)\s*\? paths\.admin\.reconsideration\(sampleId\)/);
  const icc = read('src/sections/admin/initial-credit-checking-view.tsx');
  assert.match(icc, /label: 'Go to Reconsideration'/);
  assert.doesNotMatch(icc, /reconsiderFiles/);
  const page = read('src/sections/admin/reconsideration-view.tsx');
  assert.match(page, /label: 'Proceed to Call Report', onClick: \(\) => setProceedOpen\(true\)/);
  // The report it failed on is shown on the page, the Reconsideration decision below it.
  assert.ok(page.indexOf('<CreditCheckingResultContent hideHeader sample={sample} showCallReportReject />') < page.indexOf('<AdminDecisionCard'));
  assert.doesNotMatch(page, /AdminPreviewCard/);
  // Laid out like the report page (navy report header), Reconsideration below.
  assert.match(page, /<ResultPageHeader\s+title="Initial Credit Checking Result"/);
  assert.doesNotMatch(page, /AdminApprovalHeaderCard/);
  assert.match(page, /<AdminLabeledField label="Remarks">/);
  assert.match(page, /<AdminLabeledField label="Supporting files">\s*<AdminFileDropzone/);
  assert.match(page, /const canProceed = !!remarks\.trim\(\) && files\.length > 0/);
  const proceed = page.slice(page.indexOf('const handleProceed'), page.indexOf('const handleNotify'));
  assert.match(proceed, /addDecisionHistory\(entry\)/);
  assert.match(proceed, /setCreditChecking\(\{ decision: 'approved' \}\)/);
  assert.match(proceed, /router\.push\(paths\.admin\.callReport\(encodedId\)\)/);
  assert.match(proceed, /saveSampleReconsideration\(/);
});

test('the remarks and proof files show in the Decision History on the details card, profile and Call Report Approval', () => {
  assert.match(read('src/sections/admin/application-details-card.tsx'), /<AdminDecisionHistory items=\{review\.decisionHistory\} \/>/);
  assert.match(read('src/sections/admin/applicant-profile-view.tsx'), /<AdminDecisionHistory items=\{isLive \? review\.decisionHistory : sampleEntry\?\.history \?\? \[\]\} \/>/);
  assert.match(read('src/sections/admin/call-report-approval-bundle-view.tsx'), /<AdminDecisionHistory items=\{review\.decisionHistory\} \/>/);
  const history = read('src/components/admin-ui/admin-decision-history.tsx');
  assert.match(history, /Proof files/);
  assert.match(history, /onClick=\{\(\) => openAdminFile\(file\)\}/);
});

test('samples include a Failed Initial Credit Checking and a reconsidered application with proof files', () => {
  const samples = read('src/sections/admin/sample-applications.ts');
  assert.match(samples, /statusOverride: \{ label: 'Failed Initial Credit Checking', tone: 'error' \}/);
  assert.match(samples, /kind: 'reconsideration'[\s\S]*certificate-of-full-payment/);
});

test('sample rows at Initial Credit Checking open its report, with the Sales Reject and Reconsideration', () => {
  const list = read('src/sections/admin/application-list-view.tsx');
  assert.match(list, /row\.step === 'creditChecking'\s*\? paths\.admin\.creditCheckingResult\(sampleId\)/);
  assert.match(read('src/sections/admin/sample-reconsiderations.ts'), /step: 'callReport', statusOverride: undefined/);
  const view = read('src/sections/admin/credit-checking-result-view.tsx');
  assert.match(view, /samples\.find/);
  assert.match(view, /<CreditCheckingResultContent hideHeader sample=\{sample\} \/>/);
  const report = read('src/sections/admin/call-report/credit-checking-result-modal.tsx');
  assert.match(report, /Failed Initial Credit Checking — Sales Reject/);
  assert.match(report, /<NumberedSectionHeader>Reason for Failure<\/NumberedSectionHeader>/);
  assert.match(report, /id: 'reason-for-failure'[\s\S]*reason: failure\.reason/);
  assert.match(read('src/components/admin-ui/admin-decision-history.tsx'), /item\.reason !== undefined/);
  assert.match(report, /<b>Reason:<\/b> \{failure\.reason \|\| '—'\}/);
  assert.ok(report.indexOf('<b>Reason:</b>') < report.indexOf('Reason for Failure</NumberedSectionHeader>'));
  // Still on the report after a reconsideration — the record of why it failed.
  assert.match(report, /stillFailed \|\| lastReject/);
  assert.match(report, /review\.decisionHistory\.some\(\(entry\) => entry\.kind !== 'sales-reject'\)/);
  assert.match(report, /<NumberedSectionHeader>Reconsideration<\/NumberedSectionHeader>/);
  assert.match(report, /<AdminDecisionHistory items=\{review\.decisionHistory\.filter\(\(entry\) => entry\.kind !== 'sales-reject'\)\} \/>/);
});

test('Reconsideration can also Reject, with remarks, for the live application and a sample', () => {
  const page = read('src/sections/admin/reconsideration-view.tsx');
  assert.match(page, /secondary=\{decided \? undefined : \{ label: 'Reject', tone: 'destructive', onClick: \(\) => setRejectOpen\(true\) \}\}/);
  assert.match(page, /disabled=\{!rejectRemarks\.trim\(\)\}/);
  const reject = page.slice(page.indexOf('const handleReject'), page.indexOf('if (notified)'));
  assert.match(reject, /kind: 'rejected' as const/);
  assert.match(reject, /addToNegativeList\(/);
  assert.match(reject, /saveSampleReconsideration\(/);
  assert.match(read('src/sections/admin/sample-reconsiderations.ts'), /label: 'Rejected on Reconsideration'/);
  assert.match(read('src/sections/admin/application-list-view.tsx'), /label="Rejected on Reconsideration"/);
});



test('the Call Report seeds a sample Sales Reject + Reconsideration so the note shows without the flow', () => {
  const page = read('src/sections/admin/call-report-view.tsx');
  assert.match(page, /if \(!review\.decisionHistory\.some\(\(entry\) => entry\.kind === 'reconsideration'\)\) seedSampleReconsideration\(\)/);
  assert.match(page, /setDecisionHistory\(\(entries\) => entries\.filter\(\(entry\) => !isSampleDecision\(entry\)\)\)/);
  const sample = read('src/sections/admin/call-report/sample-reconsideration.ts');
  assert.match(sample, /id: 'sample-reconsideration'/);
  assert.match(sample, /certificate-of-full-payment/);
});

test('the Call Report shows a short grey alert under the first card with View Report', () => {
  const page = read('src/sections/admin/call-report-view.tsx');
  assert.ok(page.indexOf('officerNotesProcess="Call Report"') < page.indexOf('title="Reconsidered after Failed Initial Credit Checking"'));
  // The design system's info alert colour (Alerts & feedback).
  assert.match(page, /<AdminNotice\s+tone="info"/);
  assert.match(page, />\s*View Report\s*</);
  assert.match(page, /paths\.admin\.creditCheckingResult\(/);
});
