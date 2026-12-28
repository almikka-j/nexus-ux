'use client';

import { useMemo } from 'react';

import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';

import { useSlipSource } from '../loan-availment/loan-availment-source';
import { usePnDisclosureSource } from '../pn-disclosure/pn-disclosure-source';
import { COLLATERAL_KIND_LIST } from '../pn-disclosure/pn-disclosure-state';
import { creditFacility, creditLineExpiry } from './release-request-state';

// What the Request Release is made from (docs/260-loan-availment.md § Request Release): the Amortization
// Schedule's figures (through the PN & Disclosure's source — the same Net Proceeds and effective rate),
// the application profile's business and industry, the Credit Approval's approved loan.

export function useReleaseRequestSource() {
  const { review } = useAdmin();
  const { application } = useRegistration();
  const pn = usePnDisclosureSource();
  const slip = useSlipSource();
  return useMemo(() => {
    const draft = review.releaseRequest;
    const { amortization, disclosure } = pn;
    const { figures, account, inputs } = amortization;
    const sample = draft.sampleData || amortization.draft.sampleData;
    const profile = review.applicationProfile;
    const businessName = profile.businessName.trim();
    // The check's payees: the officer's list, else one — the business, else the borrower.
    const defaultPayee = businessName || (account.borrower !== '—' ? account.borrower : '');
    const payees = draft.checkPayees.length ? draft.checkPayees : [defaultPayee];
    const borrowerType = application.loanType === 'business' ? 'Commercial' : application.loanType === 'personal' ? 'Consumer' : sample ? 'Commercial' : '—';
    const collateral = COLLATERAL_KIND_LIST.filter((kind) => pn.collateral[kind]).join(', ') || '—';
    // The approved credit line: the Credit Approval's amount, else (sample) the schedule's principal.
    const creditLine = Number(slip.amount) || (sample ? figures.principal : 0);
    const approvedAt = review.creditApproval.decidedAt ?? (sample ? draft.startedAt : null);
    const facility = creditFacility({ creditLine, outstanding: figures.loanBalance, availment: figures.principal });
    return {
      draft,
      pn,
      amortization,
      disclosure,
      figures,
      account,
      inputs,
      payees,
      // Sample data fills these too: a personal loan has no business; its industry is the salaried one
      // (as the sample profile's).
      businessName: businessName || (sample ? (application.loanType === 'personal' ? 'Not applicable' : 'Santos General Merchandise') : '—'),
      borrowerType,
      industry: profile.industryType.trim() || (sample ? (application.loanType === 'personal' ? 'Employed / Salaried' : 'Wholesale and Retail Trade') : '—'),
      collateral,
      facilityType: inputs.subFacility || account.loanFacility,
      firstAmortization: figures.rows[0]?.date ?? inputs.startOfPayment,
      creditType: account.creditType,
      approvedAt,
      expiresAt: creditLineExpiry(approvedAt),
      facility,
    };
  }, [review.releaseRequest, review.applicationProfile, review.creditApproval.decidedAt, application.loanType, pn, slip.amount]);
}
