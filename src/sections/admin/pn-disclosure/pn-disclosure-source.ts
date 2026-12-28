'use client';

import { useMemo } from 'react';

import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';

import { LOAN_PURPOSE_OPTIONS } from '../call-report/call-report-types';
import { useAmortizationSource } from '../amortization-schedule/amortization-source';
import { collateralKinds, disclosureFigures } from './pn-disclosure-state';

// What the PN & Disclosure are made from (docs/260-loan-availment.md § PN & Disclosure): the
// Amortization Schedule's figures, the Call Report's co-makers and Loan Purpose, the application's
// collateral.

export const LOAN_PURPOSE_LABELS = LOAN_PURPOSE_OPTIONS.map((option) => option.label);

export function usePnDisclosureSource() {
  const { review } = useAdmin();
  const { application } = useRegistration();
  const amortization = useAmortizationSource();
  return useMemo(() => {
    const draft = review.pnDisclosure;
    const callReport = review.callReport;
    // Loan Purpose: the officer's, else the Call Report's, else the application's when it is one of the labels.
    const callReportPurpose = LOAN_PURPOSE_OPTIONS.find((option) => option.value === callReport.loanPurposeChangedTo)?.label ?? '';
    const applicationPurpose = LOAN_PURPOSE_LABELS.find((label) => label.toLowerCase() === (application.financialInfo?.loanPurpose ?? '').toLowerCase()) ?? '';
    const loanPurpose = draft.loanPurpose || callReportPurpose || applicationPurpose;
    const loanPurposeOther = draft.loanPurpose ? draft.loanPurposeOther : callReportPurpose === 'Other' ? callReport.loanPurposeOtherText : draft.loanPurposeOther;
    const purpose = loanPurpose === 'Other' ? loanPurposeOther.trim() : loanPurpose;
    // Two lists (2026-12-28): the PN's own Signatories (Add Signatory), and the Co-makers — the Call
    // Report's list with its complete details (Add Co-maker saves there). The PN is signed by both.
    const signatories = draft.signatories ?? [];
    const comakers = callReport.comakerChanges;
    const comakerSigners = comakers.filter((comaker) => comaker.completeName.trim());
    const collateralTypes = review.applicationProfile.collaterals.map((item) => item.type).filter(Boolean);
    const collateral = collateralKinds(collateralTypes.length || !amortization.draft.sampleData ? collateralTypes : ['Real Estate']);
    const disclosure = disclosureFigures(amortization.figures, amortization.inputs, amortization.draft.rates);
    return {
      draft,
      amortization,
      loanPurpose,
      loanPurposeOther,
      purpose,
      comakers,
      comakerSigners,
      signatories,
      collateral,
      disclosure,
    };
  }, [review.pnDisclosure, review.callReport, review.applicationProfile.collaterals, application.financialInfo, amortization]);
}
