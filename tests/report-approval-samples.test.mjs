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
    creditScoring: { status: 'pending-approval', filled: true },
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

  assert.equal(next({ ...ready(), creditScoring: { status: 'not-submitted', filled: false } }), 'fill-credit-scoring');
  assert.equal(next({ ...ready(), creditScoring: { status: 'not-submitted', filled: true } }), 'submit-credit-scoring');
  assert.equal(next({ ...ready(), financial: { anyFilled: false, unsubmittedFilledParts: [] } }), 'fill-financial-reports');
  assert.equal(next({ ...ready(), financial: { anyFilled: true, unsubmittedFilledParts: ['cash-flow'] } }), 'submit-financial-report');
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
    'credit-scoring/credit-scoring-approval-detail-view.tsx',
  ]) {
    assert.match(read(file), /useReportApprovalSamples\((?:'[a-z-]+')?\);/, file);
  }
});

test('Approved By only shows once the call report is actually approved', () => {
  const modal = readFileSync(new URL('../src/sections/admin/call-report/call-report-result-modal.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(modal, /showApproverFallback/);
  assert.match(modal, /\{isApproved && \(/);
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
    creditScoring: { status: 'not-submitted', filled: false },
    financial: { anyFilled: false, unsubmittedFilledParts: [] },
  };
  assert.equal(next(everythingOpen, 'call-report'), 'submit-call-report');
  assert.equal(next(everythingOpen, 'credit-scoring'), 'fill-credit-scoring');
  assert.equal(next(everythingOpen, 'financial-report'), 'fill-financial-reports');
  assert.equal(next(everythingOpen, 'appraisal'), null);
  assert.equal(next({ ...everythingOpen, hasApplication: false }, 'appraisal'), 'load-application');
});
