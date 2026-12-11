'use client';

import { useMemo } from 'react';

import { useAdmin } from 'src/auth/admin-context';

import { useLegalContext } from '../legal/use-legal-context';
import { withFacilityEdits } from '../credit-approval/credit-approval-report';
import { LEGAL_DOCUMENT_OPTIONS } from '../credit-approval/credit-approval-options';
import { clean, letterEdits, approvalLetterFields, type LetterSecurity } from './approval-letter-fields';

// The Approval Letter's fields for the open application (docs/218-reviews-and-approval.md) — what
// Download puts in the letter; the pure builder is approval-letter-fields.ts. Legal's edits (Legal View,
// 2026-12-10 — Account Name, Address, Terms and Conditions) sit in `approvalLetter.fields` and win over
// the auto-filled values, wherever the letter shows (Reviews and Approval, Memorandum Approval).

/** The letter's fields for the open application — what Download puts in the letter. */
export function useApprovalLetterFields(): Record<string, string> {
  const { review } = useAdmin();
  const context = useLegalContext();
  return useMemo(() => {
    const { creditApproval, appraisal, applicationProfile } = review;
    const snapshot = creditApproval.submittedSnapshot;
    const report = snapshot ? withFacilityEdits(snapshot.report, creditApproval.facilityEdits) : null;
    const summary = (label: string) => report?.facilitySummary.find(([name]) => name === label)?.[1];
    const fromAppraisal: LetterSecurity[] = appraisal.reportBundles.flatMap((bundle) => {
      const estate = bundle.realEstateReport;
      if (!estate) return [];
      return estate.landTitles
        .filter((title) => clean(title.titleNo))
        .map((title) => ({
          tct: clean(title.titleNo),
          owner: clean(estate.registeredOwner),
          location: clean(estate.locationOfProperty),
          lotArea: clean(title.areaSize) ? `${clean(title.areaSize)} sq.m.` : '',
        }));
    });
    const fromCollateral: LetterSecurity[] = applicationProfile.collaterals
      .filter((item) => clean(item.refNo))
      .map((item) => ({ tct: clean(item.refNo), owner: '', location: clean(item.location), lotArea: '' }));
    const auto = approvalLetterFields({
      date: new Date(),
      accountName: clean(snapshot?.source.accountName) || context.borrower,
      address: clean(snapshot?.source.address) || context.address,
      facility: clean(creditApproval.facilityEdits.Facility) || clean(snapshot?.source.facilityType) || clean(summary('Loan Facility')),
      amount: clean(report?.recommendation.loanAmount) || (context.amount ? `₱${Number(context.amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}` : ''),
      term: clean(report?.recommendation.term) || (context.term ? `${context.term} months` : ''),
      securities: fromAppraisal.length ? fromAppraisal : fromCollateral,
      legalDocuments: [
        ...LEGAL_DOCUMENT_OPTIONS.filter((option) => creditApproval.legalDocuments.includes(option.value)).map((option) => option.label),
        ...(creditApproval.otherLegalDocuments ?? []),
      ],
    });
    return { ...auto, ...letterEdits(review.reviewsApproval.approvalLetter.fields) };
  }, [review, context]);
}
