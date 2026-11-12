// ----------------------------------------------------------------------
// The Application Profile's Activity Log (docs/250-application-profile.md):
// what happened to the application and when, newest first — built from what
// the review already records (step start / completion stamps, submissions
// and decisions, Sales Reject / Reconsideration). Pure; no extra state.
// ----------------------------------------------------------------------

export type ActivityTone = 'info' | 'success' | 'warning' | 'error' | 'neutral';
export type ActivityEntry = { at: string; title: string; detail?: string; tone: ActivityTone };

export type ActivitySource = {
  submittedAt: string | null;
  stepLabels: Record<string, string>;
  stepStarted: Record<string, string | undefined>;
  stepCompleted: Record<string, string | undefined>;
  callReport: { submittedAt: string | null; approvedAt: string | null; approvedBy: string | null };
  creditScoring: { submittedAt: string | null; decidedAt: string | null; decidedBy: string | null; status: string };
  creditApproval: { submittedAt: string | null; decidedAt: string | null; decidedBy: string | null; decision: string };
  decisions: { at: string; kind: string; step: string; by: string; remarks: string }[];
  /** Application Profile field changes (the audit trail). */
  edits?: { at: string; label: string; by: string; from: string; to: string }[];
};

const DECISION_TITLE: Record<string, { title: string; tone: ActivityTone }> = {
  'sales-reject': { title: 'Sales Rejected', tone: 'error' },
  reconsideration: { title: 'Reconsidered — proceeded to the Call Report', tone: 'success' },
  rejected: { title: 'Rejected on Reconsideration', tone: 'error' },
};

export function buildActivityLog(source: ActivitySource): ActivityEntry[] {
  const entries: ActivityEntry[] = [];
  const add = (at: string | null | undefined, title: string, tone: ActivityTone, detail?: string) => {
    if (at) entries.push({ at, title, tone, detail });
  };

  add(source.submittedAt, 'Application submitted by the borrower', 'info');
  Object.entries(source.stepStarted).forEach(([step, at]) =>
    add(at, `${source.stepLabels[step] ?? step} started`, 'neutral')
  );
  Object.entries(source.stepCompleted).forEach(([step, at]) =>
    add(at, `${source.stepLabels[step] ?? step} completed`, 'success')
  );
  add(source.callReport.submittedAt, 'Call Report submitted for approval', 'info');
  add(source.callReport.approvedAt, 'Call Report approved', 'success', source.callReport.approvedBy ? `by ${source.callReport.approvedBy}` : undefined);
  add(source.creditScoring.submittedAt, 'Credit Scoring set for approval', 'info');
  add(
    source.creditScoring.decidedAt,
    source.creditScoring.status === 'declined' ? 'Credit Scoring declined' : 'Credit Scoring approved',
    source.creditScoring.status === 'declined' ? 'error' : 'success',
    source.creditScoring.decidedBy ? `by ${source.creditScoring.decidedBy}` : undefined
  );
  add(source.creditApproval.submittedAt, 'Credit Approval submitted for review', 'info');
  add(
    source.creditApproval.decidedAt,
    `Credit Approval — ${source.creditApproval.decision || 'decided'}`,
    source.creditApproval.decision === 'declined' ? 'error' : 'success',
    source.creditApproval.decidedBy ? `by ${source.creditApproval.decidedBy}` : undefined
  );
  source.decisions.forEach((decision) => {
    const copy = DECISION_TITLE[decision.kind] ?? { title: decision.kind, tone: 'neutral' as const };
    add(decision.at, `${copy.title} (${decision.step})`, copy.tone, [decision.by && `by ${decision.by}`, decision.remarks].filter(Boolean).join(' — '));
  });

  (source.edits ?? []).forEach((edit) =>
    add(edit.at, `${edit.label} edited`, 'warning', `by ${edit.by} — “${edit.from || '—'}” → “${edit.to || '—'}”`)
  );

  return entries.sort((a, b) => b.at.localeCompare(a.at));
}
