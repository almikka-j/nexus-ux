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
      PROPOSAL_COMPUTATION_TYPE_OPTIONS: opts(['diminishing-balance', 'Diminishing Balance']),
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
      loanFacilityChangedTo: '', proposedFacilityProduct: 'clean-loan', proposalComputationType: 'diminishing-balance', amlIsPep: '', loanPurposeChangedTo: '',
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
  assert.equal(collect(review()).interestType, 'Diminishing Balance');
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

test('each assessment row summarises what that step covers, even before approval', () => {
  const source = collect(review({
    creditChecking: { decision: 'approved', bureauFindingStatus: 'negative', bureauFindingReason: 'Past due', justificationText: 'Settled' },
    creditInvestigation: {
      decision: 'pending',
      report: { recommendation: 'proceed-with-conditions', employerName: 'ABC Corp', position: 'Manager', salary: '50,000', negativeRecordFinding: 'no-negative-findings-both-cmap-nfis' },
    },
    appraisal: { headApprovalStatus: 'pending', reportBundles: [{ appraiserName: 'J. Cruz', realEstateReport: { appraisedValue: '1,200,000' } }] },
  }));
  assert.equal(source.steps.initialChecking.summary, 'Approved · Bureau: Negative findings (Past due) · Justification: Settled');
  assert.equal(source.steps.callReport.summary, 'Identity: Maria Santos');
  assert.equal(
    source.steps.creditInvestigation.summary,
    'Recommendation: proceed with conditions · Income: ABC Corp · Manager · Salary ₱50,000.00 · No adverse findings (CMAP / NFIS)'
  );
  assert.equal(source.steps.appraisal.summary, '1 appraisal report · Appraiser: J. Cruz · Appraised value ₱1,200,000.00');
});

test('collaterals: the profile\'s Offered Collateral plus the checklist TCTs, one per Ref. No., with the appraised value', () => {
  const source = collect(review({
    applicationProfile: { collaterals: [{ id: 'c1', type: 'Real Estate', refNo: 'TCT 001', marketValue: '', location: 'Makati City' }] },
    requirementChecklist: {
      appraisalGroups: [
        { id: 'g1', tctNumber: 'TCT-001'.replace('-', ' '), collateralType: 'real-estate', reportId: 'b1' },
        { id: 'g2', tctNumber: 'CR-55', collateralType: 'chattel', reportId: null },
      ],
    },
    appraisal: { headApprovalStatus: 'pending', reportBundles: [{ id: 'b1', tctGroupIds: ['g1'], realEstateReport: { appraisedValue: '1,500,000', locationOfProperty: 'Lot 5' } }] },
  }));
  assert.deepEqual(JSON.parse(JSON.stringify(source.collaterals)), [
    { id: 'profile:c1', type: 'Real Estate', refNo: 'TCT 001', appraisedValue: 1500000, sharedReport: false, location: 'Makati City' },
    { id: 'tct:g2', type: 'Chattel', refNo: 'CR-55', appraisedValue: null, sharedReport: false, location: '' },
  ]);
});
