import type { SemanticTone } from 'src/components/admin-ui';

import type { Committee, AttendeeVote, PresentationStatus } from './presentation-types';

export const COMMITTEES: { value: Committee; label: string }[] = [
  { value: 'smt', label: 'Senior Management Team (SMT)' },
  { value: 'crecom', label: 'Credit Committee (CRECOM)' },
  { value: 'execom', label: 'Executive Committee (EXECOM)' },
];

export const PRESENTATION_STATUS_COPY: Record<PresentationStatus, { label: string; tone: SemanticTone }> = {
  'not-ready': { label: 'Not ready', tone: 'neutral' },
  'for-approval': { label: 'For Approval', tone: 'info' },
};

export const AVAILABILITY_OPTIONS = [
  { value: 'present' as const, label: 'Present' },
  { value: 'absent' as const, label: 'Absent' },
];

// The vote choices (2026-11-26): Approved / Declined / Deferred.
export const VOTE_OPTIONS = [
  { value: 'approved' as const, label: 'Approved' },
  { value: 'declined' as const, label: 'Declined' },
  { value: 'deferred' as const, label: 'Deferred' },
];

export const VOTE_COPY: Record<Exclude<AttendeeVote, ''>, { label: string; tone: SemanticTone }> = {
  approved: { label: 'Approved', tone: 'success' },
  declined: { label: 'Declined', tone: 'error' },
  deferred: { label: 'Deferred', tone: 'warning' },
};

/** Declined and Deferred need remarks; Approved may be saved as is. */
export const voteNeedsRemarks = (vote: AttendeeVote) => vote === 'declined' || vote === 'deferred';

export const COMMITTEE_SHORT: Record<Committee, string> = { smt: 'SMT', crecom: 'CRECOM', execom: 'EXECOM' };

export const committeeLabel = (value: Committee | '') => COMMITTEES.find((item) => item.value === value)?.label ?? '—';
