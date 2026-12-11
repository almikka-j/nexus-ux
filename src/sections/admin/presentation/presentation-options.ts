import type { SemanticTone } from 'src/components/admin-ui';

import type { Committee, AttendeeVote, PresentationStage, PresentationStatus, PresentationDecision, PresentationDeferAction } from './presentation-types';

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

export const COMMITTEE_SHORT: Record<Committee, string> = { smt: 'SMT', crecom: 'CRECOM', execom: 'EXECOM' };

export const committeeLabel = (value: Committee | '') => COMMITTEES.find((item) => item.value === value)?.label ?? '—';

// Where the Presentation stands (2026-12-10) — the header's step and the Admin View's notice.
export const PRESENTATION_STAGE_COPY: Record<Exclude<PresentationStage, 'decided'>, { label: string; tone: SemanticTone }> = {
  attendees: { label: 'Setting Attendees', tone: 'neutral' },
  voting: { label: 'Voting in Progress', tone: 'info' },
  'legal-notes': { label: 'For Legal Notes', tone: 'warning' },
  result: { label: 'For Minutes & Directives', tone: 'warning' },
};

// The result (2026-12-10) — recorded by the Admin / AO once the vote is in.
export const PRESENTATION_RESULT_COPY: Record<Exclude<PresentationDecision, ''>, { label: string; tone: SemanticTone }> = {
  approved: { label: 'Approved', tone: 'success' },
  disapproved: { label: 'Disapproved', tone: 'error' },
  deferred: { label: 'Deferred', tone: 'warning' },
};

/** After Deferred (2026-12-10). */
export const DEFER_ACTION_LABEL: Record<Exclude<PresentationDeferAction, ''>, string> = {
  'requirement-checklist': 'Proceed to Requirement Checklist',
  'credit-approval': 'Proceed to Credit Approval',
  'negative-list': 'Add to Negative List',
};

/** The saved result as shown ("Deferred — Add to Negative List"). */
export const presentationDecisionLabel = (value: PresentationDecision, deferAction: PresentationDeferAction = '') =>
  value ? `${PRESENTATION_RESULT_COPY[value].label}${value === 'deferred' && deferAction ? ` — ${DEFER_ACTION_LABEL[deferAction]}` : ''}` : '';
