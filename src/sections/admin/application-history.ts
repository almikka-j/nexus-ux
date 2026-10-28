// src/sections/admin/application-history.ts
//
// The Applicant Profile's Application History: one entry per application
// the borrower has filed, each with the loan releases made under it (one
// approved application can be released in several tranches).
//
// This prototype tracks exactly one real application per borrower and has
// no loan-release model anywhere in RegistrationContext/AdminContext. So the
// current application is real (always "In Review" with no releases yet),
// and past applications and their releases are fabricated deterministically
// per email, with the same hash technique as getLoanNumber(), never
// Math.random(), so a borrower shows the same history on every reload.
// See docs/065-admin-applicant-profile.md, "Fabricated Claims".

import type { SemanticTone } from 'src/components/admin-ui/admin-tokens';

import { getLoanNumber } from 'src/utils/get-loan-number';

export type LoanReleaseStatus = 'Active' | 'Paid Off';

export type LoanRelease = {
  releaseNumber: string;
  releasedOn: string;
  amount: number;
  termMonths: number;
  status: LoanReleaseStatus;
};

export type ApplicationStatus = 'In Review' | 'Approved' | 'Cancelled' | 'Declined';

export type ApplicationHistoryEntry = {
  applicationNumber: string;
  loanType: 'personal' | 'business';
  purpose: string;
  approvedAmount: number | null;
  appliedOn: string | null;
  status: ApplicationStatus;
  statusLabel: string;
  statusTone: SemanticTone;
  isCurrent: boolean;
  releases: LoanRelease[];
};

const PAST_PURPOSES = ['Working Capital', 'Home Improvement', 'Debt Consolidation', 'Education', 'Business Expansion'];
const RELEASE_TERMS = [6, 12, 24, 36];
const DAY_MS = 24 * 60 * 60 * 1000;

const STATUS_TONE: Record<ApplicationStatus, SemanticTone> = {
  'In Review': 'info',
  Approved: 'success',
  Cancelled: 'neutral',
  Declined: 'error',
};

export function hashSeed(seed: string) {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function addMonths(date: Date, months: number) {
  const next = new Date(date);
  next.setUTCMonth(next.getUTCMonth() + months);
  return next;
}

function buildReleases(applicationNumber: string, approvedAmount: number, appliedOn: Date, seed: number, now: Date) {
  const count = 1 + ((seed >>> 3) % 3);
  // Equal tranches rounded down to the nearest thousand, so the total never
  // exceeds the approved amount.
  const trancheAmount = Math.floor(approvedAmount / count / 1000) * 1000;

  return Array.from({ length: count }, (_, index): LoanRelease => {
    const releasedOn = new Date(appliedOn.getTime() + (30 + index * 90) * DAY_MS);
    const termMonths = RELEASE_TERMS[((seed >>> 5) + index) % RELEASE_TERMS.length];
    return {
      releaseNumber: `${applicationNumber}-R${index + 1}`,
      releasedOn: releasedOn.toISOString(),
      amount: trancheAmount,
      termMonths,
      status: addMonths(releasedOn, termMonths) < now ? 'Paid Off' : 'Active',
    };
  });
}

function buildPastApplication(email: string, index: number, now: Date): ApplicationHistoryEntry {
  const seed = hashSeed(`${email}:${index}`);
  const applicationNumber = `PGFC-${(seed % 1000000).toString().padStart(6, '0')}`;
  let status: ApplicationStatus = 'Approved';
  if (seed % 5 === 0) status = 'Cancelled';
  else if (seed % 7 === 0) status = 'Declined';
  const appliedOn = new Date(now.getTime() - ((1 + (seed % 3)) * 365 + (seed % 90)) * DAY_MS);
  const approvedAmount = status === 'Approved' ? 50000 + (seed % 40) * 10000 : null;

  return {
    applicationNumber,
    loanType: seed % 2 === 0 ? 'personal' : 'business',
    purpose: PAST_PURPOSES[seed % PAST_PURPOSES.length],
    approvedAmount,
    appliedOn: appliedOn.toISOString(),
    status,
    statusLabel: status,
    statusTone: STATUS_TONE[status],
    isCurrent: false,
    releases: approvedAmount === null ? [] : buildReleases(applicationNumber, approvedAmount, appliedOn, seed, now),
  };
}

export function buildApplicationHistory({
  email,
  current,
  now = new Date(),
}: {
  email: string;
  current: {
    loanType: 'personal' | 'business';
    purpose: string;
    amount: number;
    appliedOn: string | null;
    stepLabel: string;
  };
  now?: Date;
}): ApplicationHistoryEntry[] {
  const currentEntry: ApplicationHistoryEntry = {
    applicationNumber: getLoanNumber(email),
    loanType: current.loanType,
    purpose: current.purpose,
    approvedAmount: null,
    appliedOn: current.appliedOn,
    status: 'In Review',
    statusLabel: current.stepLabel,
    statusTone: STATUS_TONE['In Review'],
    isCurrent: true,
    releases: [],
  };

  // Same 0–2 count rule as the former buildPastLoans(), so existing
  // borrowers keep the same number of past entries.
  const pastCount = hashSeed(email) % 3;
  const past = Array.from({ length: pastCount }, (_, index) => buildPastApplication(email, index, now)).sort(
    (a, b) => (b.appliedOn ?? '').localeCompare(a.appliedOn ?? '')
  );

  return [currentEntry, ...past];
}
