import type { SemanticTone } from 'src/components/admin-ui';

import type { Committee, PresentationStatus } from './presentation-types';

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

export const VOTE_OPTIONS = [
  { value: 'approved' as const, label: 'Approve' },
  { value: 'declined' as const, label: 'Decline' },
];

export const COMMITTEE_SHORT: Record<Committee, string> = { smt: 'SMT', crecom: 'CRECOM', execom: 'EXECOM' };

export const committeeLabel = (value: Committee | '') => COMMITTEES.find((item) => item.value === value)?.label ?? '—';
