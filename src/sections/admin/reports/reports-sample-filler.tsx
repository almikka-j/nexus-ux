'use client';

import { useRef, useEffect } from 'react';

import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';

import { SAMPLE_APPLICATION } from '../sample-application';
import { buildSampleCallReportFields } from '../call-report/sample-call-report';
import { useSlipSource } from '../loan-availment/loan-availment-source';
import { collectCreditApprovalSource } from '../credit-approval/credit-approval-source';
import { useAmortizationSource } from '../amortization-schedule/amortization-source';

// ----------------------------------------------------------------------
// Reports page (2026-12-17): every report shows content. Inside the page's preview providers (an
// in-memory copy of the live application, never saved), each step that is still blank gets its
// sample data; a step the officer already has data in is left as it is. One step per render, in
// process order, so a later step (e.g. the Amortization) reads the values an earlier one just set.
// ----------------------------------------------------------------------

type Step =
  | 'application'
  | 'call-report'
  | 'financial'
  | 'credit-scoring'
  | 'credit-approval'
  | 'loan-availment'
  | 'amortization'
  | 'pn-disclosure'
  | 'release-request';

export function ReportsSampleFiller() {
  const { signUpData, application, hydrated: regHydrated, loadSample } = useRegistration();
  const admin = useAdmin();
  const { review, adminUser, hydrated } = admin;
  const slip = useSlipSource();
  const amortization = useAmortizationSource();
  const done = useRef(new Set<Step>());

  const officer = application.assignedOfficer ?? (adminUser ? `${adminUser.firstName} ${adminUser.lastName}` : null);
  const { callReport, creditScoring, creditApproval, loanAvailment, pnDisclosure, releaseRequest } = review;

  const blank: Record<Step, boolean> = {
    application: !signUpData || !application.personalInfo,
    'call-report': !callReport.interactionType && !callReport.identityStatus && !callReport.callDisposition,
    financial: true, // fills only the parts that are blank (fillFinancialEvaluationGaps)
    'credit-scoring':
      !creditScoring.submittedSnapshot &&
      !Object.values(creditScoring.criteria).some((entry) => entry.value !== null) &&
      !creditScoring.redFlags.some((flag) => flag.result !== 'pending'),
    'credit-approval': !creditApproval.submittedSnapshot && !creditApproval.sampleData && creditApproval.aoJustification === '',
    'loan-availment': !loanAvailment.submittedAt && !loanAvailment.requestedAt && !loanAvailment.loanableAmount,
    amortization: !review.amortization.submittedAt && !review.amortization.startedAt,
    'pn-disclosure': !pnDisclosure.submittedAt && !pnDisclosure.startedAt,
    'release-request': !releaseRequest.submittedAt && !releaseRequest.startedAt,
  };
  const order = Object.keys(blank) as Step[];
  const step = hydrated && regHydrated ? (order.find((key) => blank[key] && !done.current.has(key)) ?? null) : null;

  useEffect(() => {
    if (!step) return;
    done.current.add(step);
    switch (step) {
      case 'application':
        loadSample(SAMPLE_APPLICATION);
        break;
      case 'call-report':
        admin.setCallReport(
          buildSampleCallReportFields({
            firstName: signUpData?.firstName ?? '',
            assignedOfficer: application.assignedOfficer,
            desiredLoanAmount: application.financialInfo?.desiredLoanAmount,
            loanTermMonths: application.financialInfo?.loanTermMonths,
          })
        );
        break;
      case 'financial':
        admin.fillFinancialEvaluationGaps();
        break;
      case 'credit-scoring':
        admin.fillCreditScoringSample();
        break;
      case 'credit-approval': {
        // Same collateral pick as the Credit Approval page's sample: its real estate, else all.
        const collaterals = signUpData ? collectCreditApprovalSource(signUpData, application, review).collaterals : [];
        const realEstate = collaterals.filter((item) => item.type === 'Real Estate');
        admin.fillCreditApprovalSample(application.loanType, (realEstate.length ? realEstate : collaterals).map((item) => item.id));
        break;
      }
      case 'loan-availment':
        admin.fillLoanAvailmentSample({ amount: slip.amount, rate: slip.rate, term: slip.term }, officer);
        break;
      case 'amortization':
        admin.fillAmortizationSample(amortization.defaults, officer);
        break;
      case 'pn-disclosure':
        admin.fillPnDisclosureSample(amortization.defaults, officer);
        break;
      case 'release-request':
        admin.fillReleaseRequestSample(amortization.defaults, officer);
        break;
      default:
        break;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  return null;
}
