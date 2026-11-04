import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const opts = (...pairs) => pairs.map(([value, label]) => ({ value, label }));

function collect(review) {
  const modules = {
    'src/utils/get-loan-number': { getLoanNumber: () => 'PGF-1' },
    '../financial-summary-calcs': { computeDscr: () => ({ asOf: { pct100: null } }) },
    '../call-report/call-report-types': {
      RISK_DRIVER_OPTIONS: [], LOAN_PURPOSE_OPTIONS: [], YES_NO_VERIFY_OPTIONS: [], REPAYMENT_SOURCE_TYPE_OPTIONS: [],
      PAYMENT_HISTORY_DESCRIPTOR_OPTIONS: [], LOAN_FACILITY_OPTIONS: opts(['clean-loan', 'Clean Loan']),
    },
  };
  const source = readFileSync(new URL('../src/sections/admin/credit-approval/credit-approval-source.ts', import.meta.url), 'utf8');
  const exports = {};
  runInNewContext(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, {
    exports,
    require: (name) => modules[name],
  });
  return exports.collectCreditApprovalSource({ email: 'a@b.c', firstName: 'Maria', lastName: 'Santos', mobile: '' }, { loanType: null, financialInfo: null, personalInfo: null }, review);
}

function review(overrides = {}) {
  return {
    callReport: {
      loanFacilityChangedTo: '', proposedFacilityProduct: 'clean-loan', amlIsPep: '', loanPurposeChangedTo: '',
      primaryRepaymentSourceChangedTo: '', proposedLoanAmount: '', proposalInterestRate: '', proposalInterestRateBasis: '',
      proposedLoanTermMonths: '', callReportApprovalStatus: 'not-submitted', amlPaymentHistory: '', primaryRiskDrivers: [], reasonKeyCondition: '',
    },
    creditChecking: { decision: 'pending', bureauFindingStatus: 'pending' },
    creditInvestigation: { decision: 'pending', report: { recommendation: '' } },
    appraisal: { headApprovalStatus: 'pending', reportBundles: [] },
    creditScoring: { approvalStatus: 'not-submitted', submittedSnapshot: null },
    financialReportApprovals: { a: { status: 'not-submitted' } },
    bankLoans: {}, financialHighlights: {}, financialStatement: {},
    ...overrides,
  };
}

test('facility type shows the option label, not its code', () => {
  assert.equal(collect(review()).facilityType, 'Clean Loan');
});

test('a declined scorecard does not feed the report and its step reads Declined', () => {
  const snapshot = { draft: { criteria: {} }, computed: { totalScore: 70, preliminaryGrade: 'Moderate', finalAssessment: { creditRecommendation: { selected: 'Approve' } } } };
  const source = collect(review({ creditScoring: { approvalStatus: 'declined', submittedSnapshot: snapshot } }));
  assert.equal(source.creditScoring, null);
  assert.equal(source.steps.creditScoring.status, 'declined');
  assert.match(source.steps.creditScoring.summary, /Declined/);
});

test('rejected or declined steps read Declined, not Complete', () => {
  const source = collect(review({
    creditChecking: { decision: 'rejected', bureauFindingStatus: 'negative' },
    creditInvestigation: { decision: 'rejected', report: { recommendation: '' } },
    appraisal: { headApprovalStatus: 'declined', reportBundles: [{}] },
  }));
  assert.equal(source.steps.initialChecking.status, 'declined');
  assert.equal(source.steps.creditInvestigation.status, 'declined');
  assert.equal(source.steps.appraisal.status, 'declined');
});
