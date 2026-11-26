import { createEmptyPaymentDetails, type PaymentDetails } from 'src/auth/admin-context';

// Sample fee rows (2026-11-26) — the Application List's sample applicants (SAMPLE_APPLICATIONS
// index in `sample`), so every step of the fee flow is on screen:
// - Fee Approvals: For Approval, Pending Payment (Submit Payment).
// - Payment Verification: For Verification (Verify Payment), Paid.
// Their Submit / Verify work on that page only (kept in the page's state, never in the live
// application).

const daysAgo = (days: number) => new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

export type SampleFee = {
  sample: number;
  list: 'fee-approvals' | 'payment-verification';
  kind: 'ci-fee' | 'appraisal-fee';
  details: string;
  amount: string;
  /** 'for-approval' — waiting on the approver; 'approved' — its payment tells the rest. */
  status: 'for-approval' | 'approved';
  approvedAt: string | null;
  /** When the officer requested it (Requested On). */
  requestedAt: string;
  /** The fee's description (the approval page's line item). */
  description: string;
  /** Appraisal Fee: the bundle's TCT numbers and appraiser. */
  tctNumbers?: string[];
  appraiserName?: string;
  payment: PaymentDetails;
};

export const SAMPLE_FEES: SampleFee[] = [
  {
    sample: 0,
    list: 'fee-approvals',
    kind: 'ci-fee',
    details: 'Field verification + report preparation fee',
    amount: '3500',
    status: 'for-approval',
    approvedAt: null,
    requestedAt: daysAgo(1),
    description: 'Field verification + report preparation fee',
    payment: createEmptyPaymentDetails(),
  },
  {
    sample: 1,
    list: 'fee-approvals',
    kind: 'appraisal-fee',
    details: 'APR-2026-0412 · 1 property · Juan Reyes Appraisal',
    amount: '5000',
    status: 'approved',
    approvedAt: daysAgo(1),
    requestedAt: daysAgo(2),
    description: 'Site visit + valuation fee',
    tctNumbers: ['TCT-2024-00512'],
    appraiserName: 'Juan Reyes Appraisal',
    payment: createEmptyPaymentDetails(),
  },
  {
    sample: 2,
    list: 'payment-verification',
    kind: 'ci-fee',
    details: 'Field verification + report preparation fee',
    amount: '3500',
    status: 'approved',
    approvedAt: daysAgo(3),
    requestedAt: daysAgo(4),
    description: 'Field verification + report preparation fee',
    payment: {
      ...createEmptyPaymentDetails(),
      paymentMethod: 'bank-transfer',
      depositedTo: 'BDO - Main Account',
      orNumber: 'BT-20261124-0087',
      orDate: daysAgo(2).slice(0, 10),
      remarks: 'Paid via online banking.',
      submittedAt: daysAgo(1),
      submittedBy: 'Bea Lopez',
    },
  },
  {
    sample: 3,
    list: 'payment-verification',
    kind: 'appraisal-fee',
    details: 'APR-2026-0398 · 2 properties · Juan Reyes Appraisal',
    amount: '7500',
    status: 'approved',
    approvedAt: daysAgo(6),
    requestedAt: daysAgo(7),
    description: 'Site visit + valuation fee (2 properties)',
    tctNumbers: ['TCT-2023-00871', 'TCT-2023-00872'],
    appraiserName: 'Juan Reyes Appraisal',
    payment: {
      ...createEmptyPaymentDetails(),
      paymentMethod: 'gcash',
      depositedTo: 'BPI - Main Account',
      orNumber: 'GC-7781920',
      orDate: daysAgo(5).slice(0, 10),
      remarks: '',
      submittedAt: daysAgo(4),
      submittedBy: 'Ivan Tan',
      paidAt: daysAgo(3),
    },
  },
];
