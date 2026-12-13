'use client';

import { useMemo } from 'react';

import { useAdmin } from 'src/auth/admin-context';

import { useLegalContext } from '../legal/use-legal-context';
import { useSlipSource } from '../loan-availment/loan-availment-source';
import { LOAN_CYCLE_OPTIONS } from '../credit-approval/credit-approval-options';
import { amortizationFigures, effectiveAmortization, type AmortizationDefaults } from './amortization-state';

// What the Amortization Schedule is computed from (docs/260-loan-availment.md § Amortization
// Schedule): the Processing Slip's values and the Credit Approval's Loan Cycle as defaults, the
// account details as values.

export function useAmortizationSource() {
  const { review } = useAdmin();
  const slipSource = useSlipSource();
  const context = useLegalContext();
  return useMemo(() => {
    const draft = review.amortization;
    const loanCycle = LOAN_CYCLE_OPTIONS.find((option) => option.value === review.creditApproval.loanCycle)?.label ?? '';
    const defaults: AmortizationDefaults = { slip: review.loanAvailment, loanCycle };
    const inputs = effectiveAmortization(draft, defaults);
    const figures = amortizationFigures(draft, inputs);
    const year = new Date(draft.startedAt ?? Date.now()).getFullYear();
    return {
      draft,
      defaults,
      inputs,
      figures,
      account: {
        borrower: slipSource.accountName || context.borrower || '—',
        contact: context.mobile || '—',
        email: context.email || '—',
        // Sample data fills everything: a sample address / facility when the earlier steps have none.
        address: context.address || (draft.sampleData ? '123 Rizal Avenue, Brgy. San Antonio, Makati City, Metro Manila' : '—'),
        // Promissory Note No. — the application number with the year (to confirm the series with Finance).
        promissoryNote: context.applicationNo ? context.applicationNo.replace('PGFC-', `PGFC-${year}-`) : '—',
        loanFacility: slipSource.loanFacility !== '—' ? slipSource.loanFacility : draft.sampleData ? 'Business Loan' : '—',
        // The approved loan (as on the Processing Slip's header) — the first card's chips.
        // With sample data on, a value the earlier steps don't have yet takes the schedule's own — no blanks.
        approvedAmount: slipSource.creditLine !== '—' ? slipSource.creditLine : draft.sampleData && figures.principal ? `₱${figures.principal.toLocaleString('en-US', { minimumFractionDigits: 2 })}` : '—',
        creditType: slipSource.creditType !== '—' ? slipSource.creditType : draft.sampleData ? 'SME Loan' : '—',
        approvedTerms:
          slipSource.approvedTerms !== '—'
            ? slipSource.approvedTerms
            : draft.sampleData && inputs.interestRate
              ? `${inputs.interestRate}% · ${inputs.term} ${inputs.termUnit.toLowerCase()}`
              : '—',
      },
    };
  }, [review.amortization, review.creditApproval.loanCycle, review.loanAvailment, slipSource, context]);
}
