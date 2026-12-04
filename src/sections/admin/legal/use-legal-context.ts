'use client';

import { useMemo } from 'react';

import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';

import { getLoanNumber } from 'src/utils/get-loan-number';

import { withFacilityEdits } from '../credit-approval/credit-approval-report';

import './legal-template-store'; // loads the uploaded templates (Legal Document Management)

import type { LegalContext } from './legal-templates';

// The application's details the generated documents are prefilled with (2026-12-03, lifted from
// the Legal page) — the Legal documents and the Approval Letter (Reviews and Approval) share it.

export function useLegalContext(): LegalContext {
  const { signUpData, application } = useRegistration();
  const { review } = useAdmin();
  return useMemo(() => {
    const info = application.personalInfo;
    const fin = application.financialInfo;
    const snapshot = review.creditApproval.submittedSnapshot;
    const recommendation = snapshot ? withFacilityEdits(snapshot.report, review.creditApproval.facilityEdits).recommendation : null;
    const collaterals = review.applicationProfile.collaterals;
    const [collateral] = collaterals;
    const number = (value: string | undefined) => (value ?? '').replace(/[^\d.]/g, '');
    return {
      borrower: signUpData ? [signUpData.firstName, signUpData.middleName, signUpData.lastName].filter(Boolean).join(' ') : '',
      address: info ? [info.address, info.barangay, info.city, info.province].filter(Boolean).join(', ') : '',
      amount: number(recommendation?.loanAmount) || (fin ? String(fin.desiredLoanAmount) : ''),
      term: number(recommendation?.term) || (fin ? String(fin.loanTermMonths) : ''),
      rate: number(recommendation?.interestRate),
      collateral: collateral ? [collateral.type, collateral.location].filter(Boolean).join(' — ') : '',
      tct: collateral?.refNo ?? '',
      spouse: info?.spouseFirstName ? `${info.spouseFirstName} ${info.spouseLastName ?? ''}`.trim() : '',
      date: new Date().toISOString().slice(0, 10),
      // The uploaded templates' system fields (2026-12-04, template-placeholders.ts).
      applicationNo: signUpData ? getLoanNumber(signUpData.email) : '',
      mobile: signUpData?.mobile ?? '',
      email: signUpData?.email ?? '',
      tin: info?.tinNumber ?? '',
      collateralList: collaterals.map((item) => [item.type, item.refNo, item.location].filter(Boolean).join(' — ')).join('\n'),
    };
  }, [application, signUpData, review.creditApproval, review.applicationProfile.collaterals]);
}
