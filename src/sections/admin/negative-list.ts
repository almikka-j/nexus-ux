import type { SemanticTone } from 'src/components/admin-ui';

// The Negative List (docs/130-sales-reject-application.md, 2026-12-10): where in the process each
// applicant was rejected or added — Reconsideration (Not Approved), the Presentation (Disapproved, or
// Deferred → Add to Negative List) or Reviews and Approval (the client Declined). Entries from before
// the process was recorded came only from Reconsideration.

export type NegativeListProcess = 'reconsideration' | 'presentation' | 'reviews-approval';

export const NEGATIVE_LIST_PROCESS_COPY: Record<NegativeListProcess, { label: string; tone: SemanticTone }> = {
  reconsideration: { label: 'Reconsideration', tone: 'warning' },
  presentation: { label: 'Presentation', tone: 'info' },
  'reviews-approval': { label: 'Reviews and Approval', tone: 'success' },
};

/** Sample entries (Fill with Sample Data on the Negative List) — one per process. */
export const SAMPLE_NEGATIVE_LIST: {
  email: string;
  name: string;
  reason: string;
  process: NegativeListProcess;
  outcome: string;
  recordedBy: string;
  hoursAgo: number;
}[] = [
  {
    email: 'ramon.delacruz@example.com',
    name: 'Ramon Dela Cruz',
    reason: 'Unverified income; two bounced checks on record with the bank.',
    process: 'reconsideration',
    outcome: 'Not Approved — Client Notified',
    recordedBy: 'Liza Manalo',
    hoursAgo: 72,
  },
  {
    email: 'teresa.go@example.com',
    name: 'Teresa Go',
    reason: 'Collateral value below the policy loan-to-value; adverse findings in the CI report.',
    process: 'presentation',
    outcome: 'Disapproved',
    recordedBy: 'Liza Manalo',
    hoursAgo: 30,
  },
  {
    email: 'joel.ramirez@example.com',
    name: 'Joel Ramirez',
    reason: 'The client declined the approved terms on the Approval Letter.',
    process: 'reviews-approval',
    outcome: 'Client Declined',
    recordedBy: 'Liza Manalo',
    hoursAgo: 5,
  },
];
