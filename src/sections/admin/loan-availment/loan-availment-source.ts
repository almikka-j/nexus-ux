'use client';

import { useMemo } from 'react';

import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';

import { useLegalContext } from '../legal/use-legal-context';
import { useApprovalLetterFields } from '../reviews-approval/approval-letter';

import type { LoanAvailmentDraft } from './loan-availment-state';

// The approved loan a Processing Slip is for (docs/260-loan-availment.md) and the slip's display
// helpers — shared by the slip's page and its report page.

export const peso = (value: string) => {
  const amount = Number(String(value).replace(/[^\d.]/g, ''));
  return value && Number.isFinite(amount) && amount > 0 ? `₱${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '—';
};

export const longDate = (value: string | null | undefined) =>
  value ? new Date(value.length === 10 ? `${value}T00:00:00` : value).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: '2-digit' }) : '—';

/** The approved loan the slip is for — auto-filled, shown as values. */
export function useSlipSource() {
  const { review } = useAdmin();
  const { application } = useRegistration();
  const letter = useApprovalLetterFields();
  const context = useLegalContext();
  return useMemo(() => {
    const { creditApproval } = review;
    const snapshot = creditApproval.submittedSnapshot;
    const summary = (label: string) => snapshot?.report.facilitySummary.find(([name]) => name === label)?.[1];
    const clean = (value: string | undefined) => (value && value !== '—' ? value.trim() : '');
    const loanType = application.loanType === 'business' ? 'Business Loan' : application.loanType === 'personal' ? 'Personal Loan' : '';
    // Nothing waits on Loan Availment (2026-12-14): with sample data on, a value the earlier steps
    // don't have yet takes a sample one, so the header has no blanks.
    const sample = review.loanAvailment.sampleData;
    const slipAmount = peso(review.loanAvailment.loanableAmount);
    return {
      accountName: letter.borrower || context.borrower,
      creditLine: clean(letter.amount) || (context.amount ? peso(context.amount) : '') || (sample ? slipAmount : '') || '—',
      creditType: clean(creditApproval.facilityEdits.Facility) || clean(snapshot?.source.facilityType) || (sample ? 'SME Loan' : '') || '—',
      loanFacility: clean(creditApproval.facilityEdits['Loan Facility']) || clean(summary('Loan Facility')) || loanType || (sample ? 'Business Loan' : '') || '—',
      // The Credit Approval's rate and term (sample: the slip's own).
      approvedTerms:
        [
          context.rate ? `${context.rate}%` : sample && review.loanAvailment.interestRate ? `${review.loanAvailment.interestRate}%` : '',
          context.term ? `${context.term} months` : sample && review.loanAvailment.term ? termLabel(review.loanAvailment) : '',
        ]
          .filter(Boolean)
          .join(' · ') || '—',
      amount: context.amount,
      rate: context.rate,
      term: context.term,
    };
  }, [review, application.loanType, letter, context]);
}

export const termLabel = (draft: LoanAvailmentDraft) =>
  draft.term ? `${draft.term} ${(draft.term === '1' ? draft.termUnit.replace(/s$/, '') : draft.termUnit).toLowerCase()}` : '—';
