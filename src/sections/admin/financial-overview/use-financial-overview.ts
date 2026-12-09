'use client';

import { useRegistration } from 'src/auth/registration-context';
import { useAdmin, FINANCIAL_PERIODS, FINANCIAL_PERIOD_LABELS } from 'src/auth/admin-context';

import { LOAN_FACILITY_OPTIONS, LOAN_PURPOSE_OPTIONS } from '../call-report/call-report-types';
import { fPct, fRatio, deriveHighlightsRow } from '../financial-summary-calcs';
import { nexusCharacter, nexusDashboard, nexusValidation, nexusRiskClassification } from './financial-overview-nexus';
import {
  peso,
  label,
  pickAuto,
  cashflowDsr,
  CAPITAL_CHECKS,
  CONDITION_CHECKS,
  autoCapital,
  parseAmount,
  autoDecision,
  weightedScores,
  autoBankSummary,
  autoBankAnalysis,
  bankSummaryTotals,
  bankAnalysisResult,
  characterAutoResults,
  characterScoringResults,
  effectiveBankSummary,
  overviewCollateralRows,
  constructedCashflowRows,
} from './financial-overview-state';

// ----------------------------------------------------------------------
// Everything the Financial Evaluation Overview form and report show, read
// once: the analyst's inputs, the auto values from the earlier steps
// (display-only), and the system's NEXUS reads. Only Recommended Amount,
// Tenor and Interest Rate take an auto default the analyst can override.
// ----------------------------------------------------------------------

const EMPTY = '—';
const or = (value: string | null | undefined) => (value && value.trim() ? value : EMPTY);

export function useFinancialOverview() {
  const { review } = useAdmin();
  const { signUpData, application } = useRegistration();
  const overview = review.financialEvaluationOverview;
  const approval = review.financialReportApprovals.overview;

  const info = application.financialInfo;
  const personal = application.personalInfo;
  const applicantName = signUpData ? `${signUpData.firstName} ${signUpData.lastName}` : EMPTY;
  const facilityChange = review.callReport.loanFacilityChangedTo;
  const loanType = application.loanType ? `${application.loanType === 'business' ? 'Business' : 'Personal'} Loan` : EMPTY;
  const facility = facilityChange ? label(LOAN_FACILITY_OPTIONS, facilityChange) : loanType;
  const purpose = review.callReport.loanPurposeChangedTo
    ? label(LOAN_PURPOSE_OPTIONS, review.callReport.loanPurposeChangedTo)
    : or(info?.loanPurpose);
  const applied = info?.desiredLoanAmount ? peso(info.desiredLoanAmount) : EMPTY;
  const address = personal ? [personal.address, personal.barangay, personal.city, personal.province].filter(Boolean).join(', ') : '';
  const incomeSource = info?.businessType || info?.employmentStatus || '';

  const scores = weightedScores(review.creditScoring);
  const character = { ...characterAutoResults(review), ...characterScoringResults(review.creditScoring) };
  const collateral = overviewCollateralRows(review.requirementChecklist.appraisalGroups, review.appraisal.reportBundles);

  const bankSummaryAuto = autoBankSummary(review.bankStatements);
  const bankSummary = effectiveBankSummary(bankSummaryAuto, overview.bankDebits);
  const bankTotals = bankSummaryTotals(bankSummary);
  const bankAnalysisAuto = autoBankAnalysis(bankSummary, review.cashFlowStatement, review.pgfcExposureFiles);
  const bank = bankAnalysisResult(bankAnalysisAuto);
  const cashflow = constructedCashflowRows(review.cashFlowStatement);
  const capitalAuto = autoCapital(review.requirementChecklist.documents);

  const scoring = review.creditScoring.submittedSnapshot?.computed;
  const decisionAuto = autoDecision({
    cashFlow: review.cashFlowStatement,
    desiredLoanAmount: info?.desiredLoanAmount,
    incomeSource,
    scoringClassification: scoring?.finalAssessment.finalClassification.selected,
    collateralType: collateral[0]?.type,
  });
  // The analyst's terms, each defaulting to its auto value.
  const recommendedAmount = pickAuto(overview.decision.recommendedAmount, decisionAuto.recommendedAmount);
  const tenorStructure = pickAuto(overview.decision.tenorStructure, decisionAuto.tenorStructure);
  const interestRate = pickAuto(overview.decision.interestRate, decisionAuto.interestRate);
  const recommended = recommendedAmount ? peso(parseAmount(recommendedAmount)) : EMPTY;
  const capacityBasis = [
    overview.capacityBasis.bankAnalysis && 'Bank Analysis',
    overview.capacityBasis.constructedCashflow && 'Constructed Cashflow',
    overview.capacityBasis.fsIncome && 'FS Income',
  ].filter(Boolean) as string[];

  // NEXUS — the system's own assessment (financial-overview-nexus.ts).
  const nexusInput = {
    cmapFiles: review.cmapFiles,
    nfisBapFiles: review.nfisBapFiles,
    cicFiles: review.cicFiles,
    loandexFiles: review.loandexFiles,
    pgfcExposureFiles: review.pgfcExposureFiles,
    cibiFiles: review.cibiForm.reportFiles,
    verification: {
      residenceVerification: character.residenceVerification,
      businessVerification: character.businessVerification,
      reputation: character.reputation,
    },
    dscr: bank.dscr,
    dsr: cashflowDsr(review.cashFlowStatement),
    capitalComplied: Object.fromEntries(
      CAPITAL_CHECKS.map(({ key }) => [key, overview.capital[key].checked || !!capitalAuto[key]?.verified])
    ) as Record<(typeof CAPITAL_CHECKS)[number]['key'], boolean>,
    conditionsComplied: Object.fromEntries(
      CONDITION_CHECKS.map(({ key }) => [key, overview.conditions[key].checked])
    ) as Record<(typeof CONDITION_CHECKS)[number]['key'], boolean>,
    collateral,
    recommendedAmount: parseAmount(recommendedAmount),
    hardStop: review.creditScoring.redFlags.some((flag) => flag.result === 'yes'),
    capacityBasis,
  };
  const nexusChecks = nexusCharacter(nexusInput);
  const nexus5c = nexusDashboard(nexusInput, nexusChecks);
  const validation = nexusValidation(nexus5c, nexusChecks);
  const riskClassification = decisionAuto.riskClassification || nexusRiskClassification(nexus5c);

  const snapshot: [string, string, string][] = [
    ['Borrower', applicantName, 'Application'],
    ['Residential Address', or(address), 'Application'],
    ['Primary Income Source', or(incomeSource), 'Application'],
    ['Facility', facility, 'Call Report'],
    ['Applied Amount', applied, 'Application'],
    ['Purpose', purpose, 'Call Report'],
    ['Loan Status', 'For Financial Evaluation', 'LMS'],
  ];

  const row = (p: (typeof FINANCIAL_PERIODS)[number]) => deriveHighlightsRow(p, review.financialStatement, review.financialHighlights);
  const highlights = {
    columns: ['Metric', ...FINANCIAL_PERIODS.map((p) => FINANCIAL_PERIOD_LABELS[p])],
    rows: (
      [
        ['Gross Sales', (p) => peso(row(p).grossSales)],
        ['Net Income', (p) => peso(row(p).netIncome)],
        ['Total Assets', (p) => peso(row(p).totalAssets)],
        ['Equity', (p) => peso(row(p).equity)],
        ['Current Ratio', (p) => fRatio(row(p).currentRatio)],
        ['Debt Equity Ratio', (p) => fRatio(row(p).debtEquityRatio)],
        ['NPM', (p) => fPct(row(p).npm)],
        ['DSCR', (p) => fRatio(row(p).debtServiceCoverageRatio)],
      ] as [string, (p: (typeof FINANCIAL_PERIODS)[number]) => string][]
    ).map(([name, render]) => [name, ...FINANCIAL_PERIODS.map(render)]),
  };

  return {
    review,
    application,
    overview,
    approval,
    applicantName,
    facility,
    purpose,
    applied,
    recommended,
    recommendedAmount,
    tenorStructure,
    interestRate,
    riskClassification,
    snapshot,
    scores,
    character,
    collateral,
    bankSummaryAuto,
    bankSummary,
    bankTotals,
    bankAnalysis: bankAnalysisAuto,
    bank,
    cashflow,
    highlights,
    capitalAuto,
    decisionAuto,
    nexusChecks,
    nexus5c,
    validation,
  };
}
