// src/sections/admin/credit-investigation/use-ci-sample-data.ts
'use client';

import { useAdmin, createEmptyPaymentDetails } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';
import type { CiReportType } from 'src/auth/admin-context';

import {
  buildSampleCiReportFields,
  SAMPLE_CI_TRANSCRIPT_FILE_NAME,
  buildClearedSampleCiReportFields,
} from './sample-ci-report';

// ----------------------------------------------------------------------
// "Fill with Sample Data" / "Remove Sample Data" for Credit Investigation,
// scoped to the CI Fee + CI Report. Shared by the Credit Investigation page
// and the separate Commercial / Consumer report pages.
//
// isSampleFilled must NOT be derived from ciFeeStatus: ciFeeStatus also
// moves to 'pending-approval'/'approved' through the real officer workflow,
// so it would mislabel the action after real work and wipe genuine CI Report
// fields if clicked. It keys off the literal transcript filename only fill()
// ever sets — a real upload never produces it.
// ----------------------------------------------------------------------

export function useCiSampleData() {
  const { signUpData, application } = useRegistration();
  const { review, setCreditInvestigation, setCiReport } = useAdmin();

  const applicantName = signUpData ? `${signUpData.firstName} ${signUpData.lastName}` : '';
  const isSampleFilled = review.creditInvestigation.report.transcriptFileName === SAMPLE_CI_TRANSCRIPT_FILE_NAME;

  const buildReport = () =>
    buildSampleCiReportFields({
      email: signUpData?.email ?? '',
      applicantName,
      personalInfo: application.personalInfo,
      financialInfo: application.financialInfo,
    });

  // `type` keeps a report page on its own type (the sample report is Commercial).
  const fill = (type?: CiReportType) => {
    setCreditInvestigation({
      ciFeeStatus: 'approved',
      ciFeeAmount: '2500',
      ciFeeAmountDescription: 'Site visit + verification fee',
      ciFeeRemarks: '',
      ciFeeSubmittedAt: new Date().toISOString(),
      ciFeeApprovedAt: new Date().toISOString(),
    });
    setCiReport(type ? { ...buildReport(), type } : buildReport());
  };

  const clear = (type?: CiReportType) => {
    setCreditInvestigation({
      ciFeeStatus: 'not-requested',
      ciFeeAmount: '',
      ciFeeAmountDescription: '',
      ciFeeRemarks: '',
      ciFeeSubmittedAt: null,
      ciFeeApprovedAt: null,
      ciFeePayment: createEmptyPaymentDetails(),
      // Back to before Proceed, so the CI Report card offers Consumer /
      // Commercial (create) again instead of View.
      decision: 'pending',
      decisionReason: '',
    });
    setCiReport(type ? { ...buildClearedSampleCiReportFields(), type } : buildClearedSampleCiReportFields());
  };

  return { isSampleFilled, fill, clear, buildReport };
}
