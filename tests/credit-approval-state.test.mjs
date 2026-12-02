import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const plain = (value) => JSON.parse(JSON.stringify(value));
const cache = new Map();
function loadTsModule(path) {
  const absolute = resolve(path);
  if (cache.has(absolute)) return cache.get(absolute);
  const { outputText } = ts.transpileModule(readFileSync(absolute, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  });
  const exports = {};
  cache.set(absolute, exports);
  runInNewContext(outputText, {
    exports,
    module: { exports },
    require(specifier) {
      const base = resolve(dirname(absolute), specifier);
      const target = [base, `${base}.ts`].find(existsSync);
      assert.ok(target, `Cannot resolve ${specifier} from ${absolute}`);
      return loadTsModule(target);
    },
  });
  return exports;
}

const root = fileURLToPath(new URL('../src/sections/admin/credit-approval/', import.meta.url));
const state = loadTsModule(resolve(root, 'credit-approval-state.ts'));
const report = loadTsModule(resolve(root, 'credit-approval-report.ts'));
const sample = loadTsModule(resolve(root, 'sample-credit-approval.ts'));

const STEP_KEYS = ['initialChecking', 'callReport', 'creditInvestigation', 'appraisal', 'financialEvaluation', 'creditScoring'];

function blankSource() {
  return {
    applicationNo: 'PGF-001', date: '', accountName: '', address: '', contactNo: '', natureOfWork: '',
    loanProduct: '', subLoanFacility: '', facilityType: '', pep: '', loanType: '', loanPurpose: '', repaymentSource: '',
    requestedAmount: null, proposedAmount: null, interestRate: '', loanTermMonths: null,
    steps: Object.fromEntries(STEP_KEYS.map((key) => [key, { status: 'not-started', summary: '' }])),
    dscr: null, creditScoring: null, paymentHistory: '', riskDrivers: [], keyCondition: '',
  };
}

test('blank draft and hydration of old storage', () => {
  const blank = plain(state.createInitialCreditApproval());
  assert.equal(blank.decision, '');
  assert.equal(blank.decidedAt, null);
  assert.deepEqual([blank.submittedAt, blank.submittedSnapshot], [null, null]);
  assert.equal(blank.racCompliance, '');
  assert.deepEqual(plain(state.hydrateCreditApproval(undefined)), blank);
  assert.deepEqual(plain(state.hydrateCreditApproval({ loanCycle: 'renewal' })), { ...blank, loanCycle: 'renewal' });
  // The old free-text loan cycle ("2") is not an option, so it clears.
  assert.deepEqual(plain(state.hydrateCreditApproval({ loanCycle: '2' })), blank);
  // Required Approval Authority is a list now (multi-select, 2026-12-03): one stored committee becomes a list of one.
  assert.deepEqual(plain(state.hydrateCreditApproval({ approvalAuthority: 'crecom' }).approvalAuthority), ['crecom']);
  assert.deepEqual(plain(state.hydrateCreditApproval({ approvalAuthority: ['smt', 'execom'] }).approvalAuthority), ['smt', 'execom']);
  assert.deepEqual(plain(state.hydrateCreditApproval({ approvalAuthority: '' }).approvalAuthority), []);
  // Legal Documents used to be free text; the checklist starts empty.
  assert.deepEqual(plain(state.hydrateCreditApproval({ legalDocuments: 'Promissory Note' })).legalDocuments, []);
  assert.equal('creditConditions' in blank, false);
  assert.deepEqual(blank.facilityEdits, {});
  assert.deepEqual(plain(state.hydrateCreditApproval({ facilityEdits: 'x' })).facilityEdits, {});
  for (const key of ['creditStrengths', 'policyDeviationReference', 'classificationBasis', 'complianceNotes']) {
    assert.equal(key in blank, false, key);
  }
  assert.equal('creditStrengths' in plain(state.hydrateCreditApproval({ creditStrengths: 'old' })), false);
});

test('submit for review freezes the report and locks it; only a review can decide', () => {
  const snapshot = { source: { applicationNo: 'PGF-1' }, report: { risks: 'Capacity' } };
  const draft = { ...state.createInitialCreditApproval(), aoJustification: 'Strong cash flow' };
  assert.equal(state.creditApprovalStatus(draft), 'not-submitted');
  assert.equal(state.decideCreditApprovalDraft(draft, 'approved', '', 'Jaime Reyes', 't'), draft);
  const submitted = state.submitCreditApprovalDraft(draft, snapshot, '2026-11-05T00:00:00Z');
  assert.deepEqual([submitted.submittedAt, plain(submitted.submittedSnapshot)], ['2026-11-05T00:00:00Z', snapshot]);
  assert.equal(state.creditApprovalStatus(submitted), 'for-review');
  assert.equal(state.isCreditApprovalLocked(submitted), true);
  assert.equal(state.submitCreditApprovalDraft(submitted, snapshot, 'later'), submitted);
});

test('a decision other than Approved needs remarks; Returned and Declined reopen for revision', () => {
  const submitted = state.submitCreditApprovalDraft(state.createInitialCreditApproval(), { source: {}, report: {} }, 's');
  assert.equal(state.decideCreditApprovalDraft(submitted, 'declined', '  ', 'Jaime Reyes', 't'), submitted);
  assert.equal(state.decideCreditApprovalDraft(submitted, '', '', 'Jaime Reyes', 't'), submitted);
  const approved = state.decideCreditApprovalDraft(submitted, 'approved', '', 'Jaime Reyes', '2026-11-05T00:00:00Z');
  assert.deepEqual([approved.decision, approved.decidedBy, approved.decidedAt], ['approved', 'Jaime Reyes', '2026-11-05T00:00:00Z']);
  assert.equal(state.creditApprovalStatus(approved), 'approved');
  assert.equal(state.isCreditApprovalLocked(approved), true);
  assert.equal(state.decideCreditApprovalDraft(approved, 'declined', 'late', 'x', 't'), approved);
  const returned = state.decideCreditApprovalDraft(submitted, 'returned', ' Need updated ITR ', 'Jaime Reyes', 't');
  assert.equal(returned.decisionRemarks, 'Need updated ITR');
  assert.equal(state.isCreditApprovalLocked(returned), false);
  const resubmitted = state.submitCreditApprovalDraft(returned, { source: {}, report: {} }, 's2');
  assert.deepEqual([resubmitted.decision, resubmitted.decisionRemarks, resubmitted.decidedBy, resubmitted.submittedAt], ['', '', null, 's2']);
});

test('sample data fills the officer inputs but never submits or decides', () => {
  const filled = sample.buildSampleCreditApproval(state.createInitialCreditApproval());
  assert.deepEqual([filled.decision, filled.submittedAt], ['', null]);
  assert.ok(filled.aoJustification && filled.racCompliance && filled.riskClassification && filled.approvalAuthority);
  assert.equal(filled.pep, 'no');
  assert.equal(filled.facilityEdits.Facility, 'SME Loan');
  // Sample data only fills fields; auto-populated parts come from the earlier steps.
  assert.deepEqual(Object.keys(filled).sort(), Object.keys(state.createInitialCreditApproval()).sort());
});

test('report builder shows — for every missing upstream value without throwing', () => {
  const built = plain(report.buildCreditApprovalReport(blankSource()));
  assert.deepEqual(built.facilitySummary.map(([label]) => label), [
    'Loan Purpose', 'Loan Facility', 'Final Recommended Amount', 'Interest Rate', 'Interest Type', 'Loan Term', 'Mode of Payments', 'Agent Commission',
  ]);
  assert.deepEqual(built.facilitySummary.map(([, value]) => value), ['—', '—', '—', '—', '—', '—', 'Post Dated Check', '—']);
  assert.deepEqual(built.assessment.map((row) => row.source), [
    '1. Initial Checking', '2. Call Report Validation', '3. Credit Investigation', '4. Appraisal Reports', '5. Financial Evaluation', '6. Credit Scoring',
  ]);
  assert.ok(built.assessment.every((row) => row.status === 'not-started' && row.summary === '—'));
  assert.deepEqual(built.indicators.map((row) => row.label), ['DSCR', 'Appraised Collateral Value', 'Total Secured Exposure / LTV', 'Payment History', 'Overall Credit Risk']);
  assert.ok(built.indicators.every((row) => row.result === '—'));
  assert.deepEqual(built.recommendation, { loanAmount: '—', interestRate: '—', term: '—' });
  assert.deepEqual([built.risks, built.mitigants, built.creditConditions], ['—', '—', '—']);
  assert.deepEqual([built.creditStrengths, built.policyDeviationReference, built.classificationBasis], ['—', '—', '—']);
  assert.deepEqual(built.complianceNotes, { rac: '', productPolicy: '', regulatory: '', deviation: '' });
  assert.equal(built.authorityBasis, '—');
});

test('report builder prefers the scorecard, then the call report, then the application', () => {
  const source = {
    ...blankSource(),
    loanType: 'Business', loanPurpose: 'Additional Working Capital', requestedAmount: 500000, proposedAmount: 450000,
    interestRate: '1.5% monthly', loanTermMonths: 24, dscr: 1.456, paymentHistory: 'On time',
    riskDrivers: ['Capacity', 'Collateral'], keyCondition: 'Assign receivables',
    creditScoring: {
      draft: { criteria: { 'appraised-collateral-value': { value: 1200000 } } },
      computed: {
        aggregateExposure: 600000, actualLtv: 50, totalScore: 82.5, preliminaryGrade: 'Low', approvalLane: 'CRECOM endorsement',
        finalAssessment: {
          residualRisk: { selected: 'Moderate' }, riskBasedPricing: 18, keyConditionsMitigants: 'REM on Lot 12',
          creditRecommendation: { selected: 'Approve with Conditions' }, policyRacException: 'Bounded RAC Exception',
        },
      },
    },
  };
  const built = plain(report.buildCreditApprovalReport(source));
  // Loan Facility is the loan type (Business / Personal); the loan product is the separate Facility.
  assert.deepEqual(built.facilitySummary.map(([, value]) => value).slice(0, 6), [
    'Additional Working Capital', 'Business', '₱450,000.00', '18% p.a.', '—', '24 months',
  ]);
  // Loan Facility prefers the Call Report facility; Interest Type is its computation type.
  const facility = plain(report.buildCreditApprovalReport({ ...source, facilityType: 'Clean Loan', interestType: 'Diminishing Balance' }));
  assert.deepEqual([facility.facilitySummary[1][1], facility.facilitySummary[4][1]], ['Business', 'Diminishing Balance']);
  assert.deepEqual(built.indicators.map((row) => row.result), ['1.46x', '₱1,200,000.00', '₱600,000.00 · LTV 50.00%', 'On time', 'Moderate']);
  assert.deepEqual(built.recommendation, { loanAmount: '₱450,000.00', interestRate: '18% p.a.', term: '24 months' });
  assert.equal(built.risks, 'Capacity, Collateral');
  assert.equal(built.authorityBasis, 'CRECOM endorsement · Recommendation: Approve with Conditions · DSCR 1.46x');
  assert.deepEqual(built.complianceNotes, {
    rac: 'Policy / RAC exception: Bounded RAC Exception',
    productPolicy: 'Approve with Conditions',
    regulatory: '',
    deviation: 'Cited deviation: Bounded RAC Exception',
  });
  assert.equal(built.mitigants, 'REM on Lot 12');
  assert.equal(built.creditConditions, 'REM on Lot 12');
  assert.equal(built.creditStrengths, 'DSCR of 1.46x covers debt service; Credit score 82.50 (Low)');
  assert.equal(built.policyDeviationReference, 'Bounded RAC Exception');
  assert.equal(
    built.classificationBasis,
    'Risk drivers: Capacity, Collateral · Residual risk Moderate · Recommendation: Approve with Conditions · Policy exception: Bounded RAC Exception'
  );
  const noScore = plain(report.buildCreditApprovalReport({ ...source, creditScoring: null, proposedAmount: null }));
  assert.deepEqual(noScore.recommendation, { loanAmount: '₱500,000.00', interestRate: '1.5% monthly', term: '24 months' });
  assert.equal(noScore.mitigants, 'Assign receivables');
});

test('sample data marks the draft so every blank auto value shows a sample, real values kept', () => {
  const filled = sample.buildSampleCreditApproval(state.createInitialCreditApproval());
  assert.equal(filled.sampleData, true);
  const blank = { source: blankSource(), report: report.buildCreditApprovalReport(blankSource()) };
  const shown = plain(sample.withSampleValues(true, blank));
  // Nothing in the header or report is left blank.
  for (const key of ['date', 'accountName', 'address', 'contactNo', 'natureOfWork', 'loanProduct', 'subLoanFacility', 'facilityType', 'pep']) {
    assert.ok(shown.source[key], key);
  }
  const values = [
    ...shown.report.facilitySummary.map(([, value]) => value),
    ...shown.report.assessment.map((row) => row.summary),
    ...shown.report.indicators.map((row) => row.result),
    ...Object.values(shown.report.recommendation),
    shown.report.risks, shown.report.mitigants, shown.report.creditConditions, shown.report.creditStrengths,
    shown.report.policyDeviationReference, shown.report.classificationBasis, shown.report.authorityBasis, ...Object.values(shown.report.complianceNotes),
  ];
  assert.ok(values.every((value) => value && value !== '—'), JSON.stringify(values));
  assert.ok(shown.report.assessment.every((row) => row.status === 'complete'));
  assert.ok(['Loan Facility', 'Interest Type', 'Agent Commission'].every((label) => Object.fromEntries(shown.report.facilitySummary)[label] !== '—'));
  assert.equal(
    shown.report.risks,
    'Capacity — seasonal dips in monthly sales; Collateral — a single property secures the whole exposure'
  );
  assert.equal(
    shown.report.mitigants,
    'Capacity — post-dated checks for the full term and a 3-month cash buffer in the operating account; Collateral — real estate mortgage at 41.67% LTV, annotated on the title, fire insurance endorsed to PGFC'
  );
  // Real values win; off means untouched.
  const real = { ...blank, source: { ...blank.source, accountName: 'Maria Santos' } };
  assert.equal(sample.withSampleValues(true, real).source.accountName, 'Maria Santos');
  assert.equal(sample.withSampleValues(false, blank), blank);
});

test('withFacilityEdits: the officer edits to the Credit Facility Summary replace the auto values, and IV follows', () => {
  const built = report.buildCreditApprovalReport({ ...blankSource(), proposedAmount: 450000, loanTermMonths: 24 });
  assert.equal(report.withFacilityEdits(built, {}), built);
  // Numbers are kept raw and formatted for the report: ₱, %, months.
  const edited = plain(report.withFacilityEdits(built, { 'Final Recommended Amount': '400000', 'Interest Rate': '16', 'Agent Commission': '1.5', 'Loan Term': '', 'Loan Purpose': 'Working Capital' }));
  const values = Object.fromEntries(edited.facilitySummary);
  assert.deepEqual(
    [values['Final Recommended Amount'], values['Interest Rate'], values['Agent Commission'], values['Loan Term'], values['Loan Purpose']],
    ['₱400,000.00', '16%', '1.5%', '—', 'Working Capital']
  );
  assert.deepEqual(edited.recommendation, { loanAmount: '₱400,000.00', interestRate: '16%', term: '—' });
  assert.equal(Object.fromEntries(plain(report.withFacilityEdits(built, { 'Loan Term': '36' })).facilitySummary)['Loan Term'], '36 months');
});

test('creditRecommendationSentence: amount, rate and term as one sentence', () => {
  const sentence = report.creditRecommendationSentence;
  assert.equal(sentence({ loanAmount: '₱450,000.00', interestRate: '18% p.a.', term: '24 months' }), 'Recommend a loan of ₱450,000.00 at 18% p.a., payable over 24 months.');
  assert.equal(sentence({ loanAmount: '₱450,000.00', interestRate: '—', term: '24 months' }), 'Recommend a loan of ₱450,000.00, payable over 24 months.');
  assert.equal(sentence({ loanAmount: '—', interestRate: '16%', term: '—' }), 'Recommend a loan at 16%.');
  assert.equal(sentence({ loanAmount: '—', interestRate: '—', term: '—' }), '—');
});

test('sample copy agrees with the values the page shows (name, amount, DSCR, LTV, loan type)', () => {
  const base = blankSource();
  const built = report.buildCreditApprovalReport({ ...base, proposedAmount: 150000, appraisalTotal: 600000, dscr: 4.27, loanType: 'Personal', accountName: 'Maria Reyes Santos' });
  const shown = plain(sample.withSampleValues(true, { source: { ...base, accountName: 'Maria Reyes Santos' }, report: built }));
  const indicators = Object.fromEntries(shown.report.indicators.map((row) => [row.label, row.result]));
  assert.equal(indicators.DSCR, '4.27x');
  assert.equal(indicators['Total Secured Exposure / LTV'], '₱150,000.00 · LTV 25.00%');
  assert.match(shown.report.creditStrengths, /DSCR of 4\.27x/);
  assert.match(shown.report.authorityBasis, /DSCR 4\.27x/);
  assert.match(shown.report.mitigants, /25\.00% LTV/);
  assert.match(shown.report.risks, /salary/);
  assert.match(shown.report.assessment.find((row) => row.key === 'callReport').summary, /Identity: Maria Reyes Santos/);
  assert.equal(sample.buildSampleCreditApproval(state.createInitialCreditApproval(), 'personal').facilityEdits.Facility, 'Housing Loan');
  assert.equal(sample.buildSampleCreditApproval(state.createInitialCreditApproval(), 'business').facilityEdits.Facility, 'SME Loan');
  // The sheet's Sub-Loan Facility / Facility Type go with the picked Facility.
  const housing = plain(sample.withSampleValues(true, { source: base, report: report.buildCreditApprovalReport(base) }, 'Housing Loan'));
  assert.deepEqual([housing.source.subLoanFacility, housing.source.facilityType], ['Housing Loan', 'Housing Loan']);
  assert.equal(report.facilityNumber('18% p.a.'), '18');
  assert.equal(report.facilityNumber('₱150,000.00'), '150000');
});

test('sample data appraises the collaterals not yet appraised (real estate share the shown value), and fills location', () => {
  const base = { ...blankSource(), address: 'Makati City', collaterals: [
    { id: 'a', type: 'Real Estate', refNo: 'TCT-1', appraisedValue: null, sharedReport: false, location: '' },
    { id: 'b', type: 'Real Estate', refNo: 'TCT-2', appraisedValue: null, sharedReport: false, location: 'Taguig' },
    { id: 'c', type: 'Chattel', refNo: 'CR-1', appraisedValue: null, sharedReport: false, location: '' },
    { id: 'd', type: 'Real Estate', refNo: 'TCT-3', appraisedValue: 900000, sharedReport: false, location: '' },
  ] };
  const shown = plain(sample.withSampleValues(true, { source: base, report: report.buildCreditApprovalReport(base) }));
  assert.deepEqual(shown.source.collaterals.map((item) => [item.id, item.appraisedValue, item.location]), [
    ['a', 600000, 'Makati City'], ['b', 600000, 'Taguig'], ['c', 350000, 'Makati City'], ['d', 900000, 'Makati City'],
  ]);
  // Sample off: untouched.
  assert.equal(sample.withSampleValues(false, { source: base, report: {} }).source.collaterals[0].appraisedValue, null);
});
