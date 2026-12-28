import type { SemanticTone } from 'src/components/admin-ui';

import {
  hydrateApproval,
  createInitialApproval,
  LOAN_PROCESSING_APPROVAL_COPY,
  type LoanProcessingApproval,
} from '../loan-processing/loan-processing-approval';
import { round2, type AmortizationComaker, type AmortizationDraft, type EffectiveAmortization, type amortizationFigures } from '../amortization-schedule/amortization-state';
import { hydrateComaker } from '../comakers/comaker';

// PN & Disclosure (docs/260-loan-availment.md § PN & Disclosure, 2026-12-16). Loan Processing's third
// page, after the Amortization Schedule: one page, two separate reports — the Promissory Note and the
// Disclosure Statement on Loan / Credit Transaction (R.A. 3765, Truth in Lending Act). Every figure
// comes from the Amortization Schedule (no second encoding); the officer only sets the Loan Purpose
// and the PN's own signatories (the co-makers are the Call Report's). One Submit, one Check → Approve
// in Report Approvals for both documents.

/** A co-maker signing the PN — the same shape as the schedule's co-makers. */
export type PnSignatory = AmortizationComaker;

export type PnDisclosureDraft = {
  /** One of the Call Report's Loan Purpose labels. Empty → the Call Report's (else the application's). */
  loanPurpose: string;
  /** When the Loan Purpose is "Other". */
  loanPurposeOther: string;
  /** null → the Amortization Schedule's co-makers; a list once the officer adds, edits or removes one. */
  signatories: PnSignatory[] | null;
  startedAt: string | null;
  preparedBy: string | null;
  submittedAt: string | null;
  submittedBy: string | null;
  /** Check → Approve in Report Approvals — one for both documents. */
  approval: LoanProcessingApproval;
  sampleData?: boolean;
};

export function createInitialPnDisclosure(): PnDisclosureDraft {
  return {
    loanPurpose: '',
    loanPurposeOther: '',
    signatories: null,
    startedAt: null,
    preparedBy: null,
    submittedAt: null,
    submittedBy: null,
    approval: createInitialApproval(),
  };
}

export function hydratePnDisclosure(value: Partial<PnDisclosureDraft> | null | undefined): PnDisclosureDraft {
  const base = createInitialPnDisclosure();
  if (!value || typeof value !== 'object') return base;
  const signatories = Array.isArray(value.signatories) ? value.signatories.map(hydrateComaker) : null;
  return { ...base, ...value, signatories, approval: hydrateApproval(value.approval, !!value.submittedAt) };
}

// ----------------------------------------------------------------------
// The documents' fixed terms — the business's PN (its screenshot, 2026-12-16). The wording is to be
// reviewed by Legal; the rates in clauses 4, 5 and 7 by Finance.

export const LENDER = 'PRIME GLOBAL FINANCE CORPORATION';
const LENDER_NAME = 'Prime Global Finance Corporation';

/** Clause 4 — on prepayment. */
export const PRETERMINATION_RATE = 10;
/** Clause 7 — attorney's / collection fees: 10% of the amount due, at least ₱30,000. */
export const COLLECTION_FEE_RATE = 10;
export const COLLECTION_FEE_MINIMUM = 30000;
/** Clause 5 when the schedule has no Amortization Penalty rate. */
export const DEFAULT_PENALTY_RATE = 5;

/** The Disclosure Statement's "Certified Correct" — PGFC's officers, as on the business's sample (to
 * confirm with Finance; one place to change them). */
export const DISCLOSURE_CERTIFIERS = [
  { name: 'LENNY S. BUENAOBRA', title: 'AVP & Head for Operations' },
  { name: 'ALFONSO INIGO A. HORTALEZA', title: 'President' },
];

/** The PN's terms and conditions. Clause 16 carries the Loan Purpose. The business's sample numbers
 * two clauses "16" and has no 11 — numbered 1–16 in order here. */
export function pnClauses({ penaltyRate, purpose }: { penaltyRate: number; purpose: string }): { text: string; items?: string[] }[] {
  return [
    { text: `This Note shall be payable at the PRINCIPAL OFFICE of ${LENDER_NAME} and/or its other office/s that ${LENDER_NAME} may designate;` },
    { text: 'In the event the maturity of this Note or the due date of any installment or interest thereon falls on a holiday or non-working day, the maturity or due date shall be understood to be on the preceding banking day;' },
    {
      text: `The following events shall be considered events of default on the loan covered by this Note, in which cases the whole sum remaining unpaid under this Note shall thereupon become immediately due and payable, at the option of ${LENDER_NAME}:`,
      items: [
        'failure to pay the loan, any installment or interest in the maturity or due date thereof;',
        'attachment or garnishment of any property, material change in ownership, death, dissolution, receivership, insolvency, suspension of payment, suspension of usual business, or similar proceedings, of any of the undersigned or his/her/their/its guarantors or sureties;',
        'any of the cases mentioned under Article 1198 of the New Civil Code and Section 39 and 40 of the General Banking Act of 2000;',
        `default in the payment by any of the undersigned or his/her/their/its guarantors or secured by pledge, assignment or mortgage by any of the undersigned or his/her/their/its guarantors, sureties, whether due to ${LENDER_NAME} or any creditor;`,
        'diminution or loss of value of any of the securities or collaterals offered to secure this Note;',
        'any material representation or warranty made by the undersigned in this Note or any other document relative to this Note shown to be incorrect or misleading;',
        `any act or event, which at the option of ${LENDER_NAME} results in the impairment of the financial responsibility of the undersigned;`,
        'non-payment of CLI/TLI charges;',
        'failure to comply with any of the terms and conditions of this Note or any other agreement relative to this Note;',
        'failure to use the proceeds of the loan in accordance with the stated purpose of this Note.',
      ],
    },
    { text: `In the event that this Note is prepaid, at the option of ${LENDER_NAME}, the undersigned shall pay ${LENDER_NAME} a sum equivalent to ten percent (${PRETERMINATION_RATE}%) per annum of the outstanding principal balance computed from date of prepayment until maturity date;` },
    { text: `In the event that this Note is not paid on maturity date or if any installment or interest payable under this Note is not paid when due, the undersigned without need of demand, the same being waived herein, shall pay ${LENDER_NAME} a penalty equivalent to ${penaltyRate}% per month of the amount due and unpaid computed from the date due until fully paid, in addition to interest and other charges;` },
    { text: `${LENDER_NAME} is hereby authorized and without need of notice to the undersigned, to hold, set off or apply to the payments of this Note or any instalment or interest payable under this Note, when due, such deposits, placements, investments or other properties belonging to the undersigned, which maybe in possession of or under the control of ${LENDER_NAME}. The undersigned irrevocably appoints ${LENDER_NAME} should it choose not to perform this mandate, as the Attorney-in-fact of the undersigned with authority to sell and dispose of, by public or private sale, any property of the undersigned, which may be in possession of ${LENDER_NAME} or under its control and to apply the proceeds thereof to the payment of this Note. The undersigned shall, however, remain liable for any deficiency;` },
    { text: `In the event that this Note is referred to an attorney or agency for collection, the undersigned shall pay attorney’s fee or collection fees equivalent to ten percent (${COLLECTION_FEE_RATE}%) of the amount due or Php${COLLECTION_FEE_MINIMUM.toLocaleString('en-US')}.00 whichever is higher, in addition to the cost and expenses of collection or litigation. Any court action arising out of this Note shall be brought in the proper courts of Pasig City;` },
    { text: `The undersigned hereby authorizes ${LENDER_NAME} to increase the interest rate above stipulated when warranted by prevailing market or economic conditions or up to the applicable maximum interest rate prescribed by law or regulation upon notice to the undersigned provided that the interest rate if increased, may also be reduced when warranted by prevailing market or economic condition or when the applicable maximum interest rate is reduced by law or regulations;` },
    { text: `The undersigned hereby authorizes ${LENDER_NAME} to verify personal information as may be required in relation to the grant of this credit accommodation;` },
    { text: `The undersigned waives his/her/their rights to the confidentiality of the information that will be obtained by ${LENDER_NAME} pursuant to Republic Act No. 10173 as a result of inquiry and agreed that this information shall remain the property of ${LENDER_NAME};` },
    { text: 'The undersigned hereby acknowledges and authorizes; a) the regular submission and disclosure of my basic credit data (as define under Republic Act No. 9510 and its implementing Rules and Regulations) to the Credit Information Corporation (CIC) as well as any updates or corrections thereof; and b) sharing of my basic credit data with other lenders authorized by the CIC, and credit reporting agencies duly credited by the CIC;' },
    { text: 'The undersigned expressly consents to any extension or renewal, in whole or in part, and/or partial payment of this Note, which may be requested by or granted to anyone or all of the undersigned, and any changes in the interest rate and other terms and conditions of the loan as a result of said extension or renewal, and shall continue to be liable thereon;' },
    { text: `The undersigned acknowledges that ${LENDER_NAME} is allowed to assign its rights under this Note;` },
    { text: 'Presentment, demand, notice of dishonor, protest or notice of any kind are hereby waived in case of judicial execution of this Note, the undersigned waives all his/her/their rights under the provisions of Rule 39, Section 13 of the 1997 Rules of Court;' },
    { text: `Any notice given to the undersigned relative to this Note, shall be considered validly received and binding upon the undersigned if served at the address/es set forth in any document submitted by the undersigned to ${LENDER_NAME};` },
    { text: `The loan shall be for the purpose of ${purpose || '________________'}.` },
  ];
}

// ----------------------------------------------------------------------
// The Disclosure Statement's figures — all from the Amortization Schedule, so its Net Proceeds is the
// schedule's.

const COLLATERAL_KINDS = ['Real Estate', 'Chattels', 'Others', 'Unsecured'] as const;
export type CollateralKind = (typeof COLLATERAL_KINDS)[number];

/** Item 9 — which boxes are ticked, from the application's collateral types. */
export function collateralKinds(types: string[]): Record<CollateralKind, boolean> {
  const realEstate = types.some((type) => /real estate/i.test(type));
  const chattels = types.some((type) => /chattel|machiner|vehicle/i.test(type));
  const others = types.some((type) => !/real estate|chattel|machiner|vehicle/i.test(type));
  return { 'Real Estate': realEstate, Chattels: chattels, Others: others, Unsecured: !types.length };
}

export const COLLATERAL_KIND_LIST = COLLATERAL_KINDS;

type Figures = ReturnType<typeof amortizationFigures>;

export function disclosureFigures(figures: Figures, inputs: EffectiveAmortization, rates: AmortizationDraft['rates']) {
  const monthly = Number(inputs.interestRate) || 0;
  // Interest: on the schedule (paid with the installments — not deducted) and discounted upfront (deducted).
  const interestNotDeducted = figures.totalInterest;
  const interestDeducted = figures.interestDiscounted;
  const financeNotDeducted = round2(interestNotDeducted);
  const financeDeducted = round2(interestDeducted + figures.processingFee);
  const totalFinance = round2(financeNotDeducted + financeDeducted);
  // Non-finance charges — every one deducted from the proceeds.
  const others = round2(figures.otherCharges + figures.loanBalance);
  const totalNonFinance = round2(figures.insurancePremium + figures.documentaryStamp + others);
  const totalDeductions = round2(financeDeducted + totalNonFinance);
  const count = figures.rows.length;
  const installment = count ? figures.amortization : 0;
  return {
    loanGranted: figures.principal,
    interestNotDeducted,
    interestDeducted,
    processingFee: figures.processingFee,
    financeNotDeducted,
    financeDeducted,
    totalFinance,
    insurancePremium: figures.insurancePremium,
    documentaryStamp: figures.documentaryStamp,
    otherCharges: figures.otherCharges,
    loanBalance: figures.loanBalance,
    others,
    totalNonFinance,
    totalDeductions,
    netProceeds: round2(figures.principal - totalDeductions),
    /** Item 6 — the finance charges over the loan granted (basis to confirm with Finance). */
    financePercent: figures.principal ? round2((totalFinance / figures.principal) * 100) : 0,
    /** % per annum — the schedule's rate is per month. */
    annualRate: round2(monthly * 12),
    count,
    installment,
    totalInstallments: figures.maturityValue,
    singlePayment: count === 1,
    penaltyRate: Number(rates.amortizationPenalty) || DEFAULT_PENALTY_RATE,
  };
}

export const EIR_NOTE = 'Shown as the nominal rate per annum until Finance confirms the effective interest rate method.';

// ----------------------------------------------------------------------

/** What Submit still needs ('' when ready). Nothing before this page is waited on (2026-12-16): once
 * an application is at PN & Disclosure, every earlier step counts as done — only the page's own input. */
export function pnDisclosureMissing(purpose: string): string {
  return purpose.trim() ? '' : 'Fill in Loan Purpose';
}

export function pnDisclosureStatus(draft: PnDisclosureDraft): { label: string; tone: SemanticTone } {
  if (draft.approval.status !== 'not-submitted') return LOAN_PROCESSING_APPROVAL_COPY[draft.approval.status];
  if (draft.submittedAt) return LOAN_PROCESSING_APPROVAL_COPY['for-checking'];
  if (draft.startedAt) return { label: 'In Progress', tone: 'warning' };
  return { label: 'Ready', tone: 'info' };
}

/** Fill with Sample Data — the Loan Purpose; the signatories are left as they are. */
export function samplePnDisclosure(current: PnDisclosureDraft, officer: string | null): PnDisclosureDraft {
  return {
    ...current,
    loanPurpose: current.loanPurpose || 'Home Renovation / Construction',
    loanPurposeOther: '',
    startedAt: current.startedAt ?? new Date().toISOString(),
    preparedBy: current.preparedBy ?? officer,
    sampleData: true,
  };
}
