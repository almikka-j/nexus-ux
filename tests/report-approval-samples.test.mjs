import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

function load() {
  const source = readFileSync(new URL('../src/sections/admin/report-approval-sample-steps.ts', import.meta.url), 'utf8');
  const exports = {};
  runInNewContext(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, {
    exports,
    require: (name) => assert.fail(`Unexpected import: ${name}`),
  });
  return exports;
}

// A session where every approval request is already actionable.
function ready() {
  return {
    hasApplication: true,
    callReport: { status: 'pending-approval', declined: false },
    appraisal: {
      bundleCount: 1,
      hasEligibleGroups: false,
      bundles: [{ feeNeeded: 'yes', feeStatus: 'approved', reportSubmitted: true }],
      paymentReceived: true,
    },
    financial: { anyFilled: true, unsubmittedFilledParts: [] },
  };
}

test('an actionable session needs no sample step', () => {
  assert.equal(load().nextReportApprovalSampleStep(ready()), null);
});

test('steps run in order until every request is actionable', () => {
  const { nextReportApprovalSampleStep: next } = load();
  assert.equal(next({ ...ready(), hasApplication: false }), 'load-application');
  assert.equal(next({ ...ready(), callReport: { status: 'not-submitted', declined: false } }), 'submit-call-report');

  const appraisal = (patch) => ({ ...ready(), appraisal: { ...ready().appraisal, ...patch } });
  assert.equal(next(appraisal({ bundleCount: 0, bundles: [], hasEligibleGroups: true })), 'create-appraisal-bundles');
  assert.equal(next(appraisal({ bundles: [{ feeNeeded: 'yes', feeStatus: 'not-submitted', reportSubmitted: false }] })), 'submit-appraisal-fee');
  assert.equal(next(appraisal({ bundles: [{ feeNeeded: 'yes', feeStatus: 'approved', reportSubmitted: false }] })), 'submit-appraisal-report');
  assert.equal(next(appraisal({ bundles: [{ feeNeeded: 'no', feeStatus: 'not-submitted', reportSubmitted: false }] })), 'submit-appraisal-report');

  assert.equal(next({ ...ready(), financial: { anyFilled: false, unsubmittedFilledParts: [] } }), 'fill-financial-reports');
  assert.equal(next({ ...ready(), financial: { anyFilled: true, unsubmittedFilledParts: ['cash-flow'] } }), 'submit-financial-report');
  // A session from before the Financial Evaluation Overview existed: fill it in, then submit it.
  assert.equal(next({ ...ready(), financial: { anyFilled: true, unsubmittedFilledParts: [], overviewFilled: false } }), 'fill-financial-overview');
});

test('real decisions are never overridden', () => {
  const { nextReportApprovalSampleStep: next } = load();
  // A declined call report keeps its decision.
  assert.equal(next({ ...ready(), callReport: { status: 'not-submitted', declined: true } }), null);
  // A declined appraisal fee is not re-submitted or approved.
  assert.equal(
    next({ ...ready(), appraisal: { ...ready().appraisal, bundles: [{ feeNeeded: 'yes', feeStatus: 'declined', reportSubmitted: false }] } }),
    null
  );
  // Approved or declined financial reports are not in unsubmittedFilledParts, so nothing happens.
  assert.equal(next({ ...ready(), financial: { anyFilled: true, unsubmittedFilledParts: [] } }), null);
});

test('every report approval page seeds its sample data', () => {
  const read = (path) => readFileSync(new URL(`../src/sections/admin/${path}`, import.meta.url), 'utf8');
  for (const file of [
    'report-approvals-view.tsx',
    'call-report-approval-bundle-view.tsx',
    'appraisal-approver-bundle-view.tsx',
    'financial-report-approval-view.tsx',
  ]) {
    assert.match(read(file), /useReportApprovalSamples\((?:'[a-z-]+')?\);/, file);
  }
});

test('Approved By only shows once the call report is actually approved', () => {
  const modal = readFileSync(new URL('../src/sections/admin/call-report/call-report-result-modal.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(modal, /showApproverFallback/);
  // The sign-off's Approved by entry is only added once approved.
  assert.match(modal, /\.\.\.\(isApproved\s*\?\s*\[/);
});

test('fee approval and payment are always left to the officer', () => {
  const { nextReportApprovalSampleStep: next } = load();
  const appraisal = (patch) => ({ ...ready(), appraisal: { ...ready().appraisal, ...patch } });
  // A pending fee waits for a manual Approve on Fee Approvals.
  assert.equal(next(appraisal({ bundles: [{ feeNeeded: 'yes', feeStatus: 'pending-approval', reportSubmitted: false }] })), null);
  // An approved fee that isn't paid yet waits for a manual Payment.
  assert.equal(next(appraisal({ paymentReceived: false, bundles: [{ feeNeeded: 'yes', feeStatus: 'approved', reportSubmitted: false }] })), null);
});

test('each approval page fills in only its own process', () => {
  const { nextReportApprovalSampleStep: next } = load();
  const everythingOpen = {
    ...ready(),
    callReport: { status: 'not-submitted', declined: false },
    financial: { anyFilled: false, unsubmittedFilledParts: [] },
  };
  assert.equal(next(everythingOpen, 'call-report'), 'submit-call-report');
  assert.equal(next(everythingOpen, 'financial-report'), 'fill-financial-reports');
  assert.equal(next(everythingOpen, 'appraisal'), null);
  assert.equal(next({ ...everythingOpen, hasApplication: false }, 'appraisal'), 'load-application');
});

// Credit Scoring is filled in and submitted by the officer only — its own
// page's floating "Fill with Sample Data", then Set for Approval.
test('samples never fill or submit Credit Scoring', () => {
  const read = (path) => readFileSync(new URL(`../src/sections/admin/${path}`, import.meta.url), 'utf8');
  assert.doesNotMatch(read('report-approval-sample-steps.ts'), /credit-scoring|creditScoring/);
  assert.doesNotMatch(read('report-approval-samples.ts'), /CreditScoring|creditScoring/);
  assert.doesNotMatch(read('credit-scoring/credit-scoring-approval-detail-view.tsx'), /useReportApprovalSamples/);
});

test('the Credit Scoring page always offers its sample action in floating settings', () => {
  const view = readFileSync(new URL('../src/sections/admin/credit-scoring/credit-scoring-view.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(view, /readOnly \? \[\] :/);
  assert.match(view, /sampleFilled \|\| readOnly \? 'Remove Sample Data' : 'Fill with Sample Data'/);
  const context = readFileSync(new URL('../src/auth/admin-context.tsx', import.meta.url), 'utf8');
  // Remove Sample Data also clears a submitted scorecard.
  assert.match(context, /clearCreditScoringSample: \(\) =>\s*setState\(\(prev\) => \(\{ \.\.\.prev, review: \{ \.\.\.prev\.review, creditScoring: createInitialCreditScoring\(\) \} \}\)\)/);
});
