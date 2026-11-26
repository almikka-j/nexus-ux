import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const plain = (value) => JSON.parse(JSON.stringify(value));

function load() {
  const source = readFileSync(new URL('../src/auth/step-completion.ts', import.meta.url), 'utf8');
  const exports = {};
  runInNewContext(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, { exports });
  return exports;
}

const review = (overrides = {}) => ({
  creditChecking: { decision: 'pending' },
  reconsideration: { decision: 'pending' },
  callReport: { callReportApprovalStatus: 'not-submitted' },
  requirementChecklist: { endorsed: false },
  creditInvestigation: { decision: 'pending' },
  appraisal: { passed: null },
  cashFlowStatement: { decision: 'pending' },
  creditScoring: { approvalStatus: 'draft' },
  creditApproval: { decision: '' },
  legal: { decision: '' },
  stepCompletedAt: {},
  ...overrides,
});

test('nothing completed keeps the same stamps object', () => {
  const { syncStepCompletion } = load();
  const r = review();
  assert.equal(syncStepCompletion(r, 'T1'), r.stepCompletedAt);
});

test('a step is stamped once when its outcome is reached, and keeps its first time', () => {
  const { syncStepCompletion } = load();
  const first = syncStepCompletion(review({ creditChecking: { decision: 'approved' } }), 'T1');
  assert.deepEqual(plain(first), { creditChecking: 'T1' });
  const again = review({ creditChecking: { decision: 'approved' }, stepCompletedAt: first });
  assert.equal(syncStepCompletion(again, 'T2'), first);
});

test('reopening a step (Revise back to pending) clears its completion', () => {
  const { syncStepCompletion } = load();
  const next = syncStepCompletion(
    review({ stepCompletedAt: { creditChecking: 'T1', callReport: 'T1' }, callReport: { callReportApprovalStatus: 'approved' } }),
    'T2'
  );
  assert.deepEqual(plain(next), { callReport: 'T1' });
});

test('step pages show when the step was started and completed', () => {
  const header = readFileSync(new URL('../src/sections/admin/application-review-header.tsx', import.meta.url), 'utf8');
  assert.match(header, /Started: <strong>\{formatStepStamp\(stepEnteredAt\)\}<\/strong>/);
  assert.match(header, /Completed: <strong>\{formatStepStamp\(stepCompletedAt\)\}<\/strong>/);
  const context = readFileSync(new URL('../src/auth/admin-context.tsx', import.meta.url), 'utf8');
  assert.match(context, /syncStepCompletion\(state\.review, new Date\(\)\.toISOString\(\)\)/);
});
