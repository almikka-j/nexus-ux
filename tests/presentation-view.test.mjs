import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../src/sections/admin/presentation/${path}`, import.meta.url), 'utf8');

test('manager page: no notice, no Status, no Mark as Presented; the profile is completed on open', () => {
  const view = read('presentation-view.tsx');
  assert.doesNotMatch(view, /Available once the Credit Approval is approved/);
  assert.doesNotMatch(view, /id="presentation-status"/);
  assert.doesNotMatch(view, /Mark as Presented|markPresented|presentation-submit/);
  // Always a form for the presenter (minutes, directives, attendance); only voting waits.
  assert.match(view, /const editable = true;/);
  assert.match(view, /reviewStep="presentation"/);
  // No "For this stage, add to the Application Profile" notice; opening the page completes the profile.
  assert.doesNotMatch(view, /profileStage=/);
  assert.match(view, /if \(signUpData && !profileComplete\) completeProfile\(\);/);
  // Sample data (a demo) always available: Fill with Sample Data and Fill with Sample Votes — on the approver screen too.
  assert.doesNotMatch(view, /status === 'not-ready'\s*\?\s*\[\]/);
  for (const file of ['presentation-view.tsx', 'presentation-approval-detail-view.tsx']) {
    const source = read(file);
    assert.match(source, /fillPresentationSample\(officer\)/, file);
    assert.match(source, /label: 'Fill with Sample Votes'/, file);
  }
});

test('sections: Report List (one list) with View Report, Voting, then Minutes & Directives — separate cards', () => {
  const sections = read('presentation-sections.tsx');
  // Report List, then Voting, then Minutes & Directives at the bottom (2026-11-26) — each its own card.
  const order = ['id="presentation-reports"', 'id="presentation-attendees"', 'id="presentation-minutes"'].map((id) => sections.indexOf(id));
  assert.match(sections, /<Box id=\{id\} sx=\{\{ \.\.\.adminCardSx, scrollMarginTop: 96 \}\}>/);
  assert.match(sections, /title="Report List"/);
  assert.doesNotMatch(sections, /AdminNumberedSectionHeader/);
  assert.ok(order.every((index, i) => index > 0 && (i === 0 || index > order[i - 1])), JSON.stringify(order));
  // No Presentation File (removed), no Additional Files (removed 2026-12-02).
  assert.doesNotMatch(sections, /presentation-file\b|Presentation File/);
  assert.match(sections, /title="Voting"/);
  for (const label of ['Initial Credit Checking', 'Call Report', 'Credit Investigation Report', 'Appraisal Report', 'Financial Evaluation Report', 'Bank Statement Analysis', 'Credit Score', 'CIC Check', 'CMAP Check', 'NFIS/BAP Check', 'Loandex Check'])
    assert.ok(sections.includes(`label: '${label}'`), label);
  // One list — no numbers, no categories (2026-11-26).
  assert.doesNotMatch(sections, /Credit Evaluation|Bureau and Database Checks|report\.number/);
  // View Report per row; no Present all, no Revise Financial Evaluation Report (2026-11-26).
  assert.doesNotMatch(sections, /Present all|PresentationReviseReport|setPresenting\(0\)/);
  assert.match(sections, /onClick=\{\(\) => setPresenting\(index\)\}/);
  assert.match(sections, />\s*View Report\s*</);
  assert.match(sections, /<PresentationPresenterDialog reports=\{reports\} index=\{presenting\}/);
  assert.match(sections, /label=\{`\$\{voting\.declined\} declined`\}/);
  // No Availability: every attendee votes, "No vote yet" until they do.
  assert.doesNotMatch(sections, /AVAILABILITY_OPTIONS|>Availability</);
  assert.match(sections, /<StatusBadge tone="neutral" label="No vote yet" \/>/);
  // Attendees: one list categorized by committee (required first); name with the position under it.
  // The admin table pattern (docs/225): AdminTableCard + head / body row tokens + primary cell (name, position under it).
  // Both tables compact (2026-11-26).
  // Report List and the attendees — both compact (Additional Files removed 2026-12-02).
  assert.equal((sections.match(/<AdminTableCard compact/g) ?? []).length, 2);
  assert.match(readFileSync(new URL('../src/components/admin-ui/admin-table.tsx', import.meta.url), 'utf8'), /compact && \{ '& thead th': \{ py: 1, px: 1\.5 \}, '& tbody td': \{ py: 0\.75, px: 1\.5 \} \}/);
  assert.match(sections, /<TableRow sx=\{adminTableHeadRowSx\}>/);
  // Name with the position under it, no avatar.
  assert.doesNotMatch(sections, /AdminTablePrimaryCell|AdminAvatar/);
  assert.match(sections, /\{attendee\.name\?\.trim\(\) && attendee\.role && <Typography sx=\{\{ fontSize: 12, color: '#8891A6' \}\}>\{attendee\.role\}<\/Typography>\}/);
  for (const head of ['>Attendee<', '>Committee<', '>Vote<', '>Last Update<', '>Remarks<']) assert.ok(sections.includes(head), head);
  assert.match(sections, /label=\{COMMITTEE_SHORT\[key\]\}/);
  // Everyone's own vote shows — never "Not required".
  assert.doesNotMatch(sections, /Not required|FieldColumnTable/);
  assert.match(sections, /saveLabel="Add Attendee"/);
  // Add Attendee: Name only, with type-ahead suggestions — no Position, no Committee (2026-12-02).
  assert.ok(sections.includes('label="Name"'));
  assert.ok(!sections.includes('label="Position"') && !sections.includes('label="Committee"'));
  assert.match(sections, /<Autocomplete\s+freeSolo\s+options=\{suggestions\}/);
  assert.match(sections, /saveDisabled=\{!adding\.name\.trim\(\)\}/);
  assert.match(sections, /confirmDialogActionToneSx\.default/);
});

test('presenter: full-screen modal, one report at a time with Previous / Next', () => {
  const dialog = read('presentation-presenter-dialog.tsx');
  assert.match(dialog, /<Dialog open=\{open\} onClose=\{onClose\} fullScreen/);
  assert.match(dialog, /component="iframe"/);
  assert.match(dialog, /onIndex\(index - 1\)/);
  assert.match(dialog, /onIndex\(index \+ 1\)/);
  assert.match(dialog, /event\.key === 'ArrowRight'/);
  // Jump to any report: the report list on the left (AdminSectionNav picker mode) — no dropdown.
  assert.match(dialog, /<AdminSectionNav\s+title="Reports"/);
  assert.match(dialog, /onSelect=\{\(id\) => onIndex\(Number\(id\)\)\}/);
  assert.doesNotMatch(dialog, /TextField|select/);
  // Inside the frame the report pages show no Back and no export.
  const header = readFileSync(new URL('../src/sections/admin/result-page-header.tsx', import.meta.url), 'utf8');
  assert.match(header, /\{!hideBack && !embedded && \(/);
  assert.match(header, /\{action && !embedded && /);
  const layout = readFileSync(new URL('../src/layouts/admin/layout.tsx', import.meta.url), 'utf8');
  assert.match(layout, /setEmbedded\(window\.self !== window\.top\)/);
});

test('approver: Report Approvals row and the vote screen', () => {
  const detail = read('presentation-approval-detail-view.tsx');
  assert.match(detail, /title="Request not found"/);
  // Always open (no Credit Approval gate); "Request not found" only without an application.
  assert.match(detail, /if \(!signUpData\) \{/);
  assert.doesNotMatch(detail, /status !== 'for-approval'/);
  for (const chip of ["'Loan Amount'", "'Committee'", "'Votes'", "'Presented By'", "'Credit Approval'"]) assert.ok(detail.includes(`label: ${chip}`), chip);
  // No "—" for want of a snapshot: the amount applied for; committees by their short names (2026-12-03).
  assert.match(detail, /desired \? fCurrency\(desired\)/);
  assert.match(detail, /committees\.map\(\(key\) => COMMITTEE_SHORT\[key\]\)\.join\(', '\)/);
  // No attendee field: the approver votes as themselves; Approved / Declined / Deferred.
  assert.doesNotMatch(detail, /Select yourself|label="Attendee"/);
  assert.match(detail, /const me = approverVoter\(draft\);/);
  assert.match(detail, /votePresentation\(me\.committee, me\.attendee\.id, vote, remarks\)/);
  // Your Vote — the shared YourVoteCard (2026-12-10): open from Proceed until the Result; optional
  // remarks on the card; once voted, Change Vote (no live buttons until then).
  assert.doesNotMatch(detail, /AdminSegmentedControl|ConfirmDialog/);
  assert.match(detail, /<YourVoteCard[\s\S]{0,120}open=\{open\}/);
  assert.match(detail, /onVote=\{\(vote, remarks\) => saveVote\(vote, remarks\)\}/);
  const decision = read('presentation-decision.tsx');
  assert.match(decision, /const editing = !!attendee && open && \(!hasVote \|\| changing\);/);
  assert.match(decision, /primary=\{editing \? \{ label: 'Approve', onClick: \(\) => vote\('approved'\), disabled: changing && current === 'approved' \} : undefined\}/);
  assert.match(decision, /Change Vote/);
  assert.match(decision, /label="Remarks \(optional\)"/);
  // Wider (lg) so the Voting table fits; Minutes & Directives / Legal Notes only once written.
  assert.match(detail, /<Container maxWidth="lg" sx=\{adminPageSx\}>\n      \{toastElement\}/);
  const sections = read('presentation-sections.tsx');
  assert.match(sections, /const showMinutes = editable \? \(stage === 'result' && view === 'minutes'\) \|\| \(stage === 'decided' && \(view === 'minutes' \|\| minutesWritten\)\) : minutesWritten;/);
  assert.match(sections, /const showLegalNotes = editable \? view === 'legal' \|\| \(!!stage && stage !== 'attendees' && stage !== 'voting'\) : hasText\(draft\.legalNotes\);/);
  const options = read('presentation-options.ts');
  assert.match(options, /value: 'approved' as const, label: 'Approved'[\s\S]*value: 'declined' as const, label: 'Declined'[\s\S]*value: 'deferred' as const, label: 'Deferred'/);
  assert.match(detail, /<PresentationContent[\s\S]*editable=\{false\}/);
  const list = readFileSync(new URL('../src/sections/admin/report-approvals-view.tsx', import.meta.url), 'utf8');
  assert.match(list, /router\.push\(paths\.admin\.reportApprovalsDetail\('presentation'\)\)/);
  const route = readFileSync(new URL('../src/app/admin/report-approvals/[kind]/page.tsx', import.meta.url), 'utf8');
  assert.match(route, /if \(params\.kind === 'presentation'\) return <PresentationApprovalDetailView \/>;/);
  // Context guards: sample only when open with a committee; Remove never wipes a real one; votes only when open.
  const context = readFileSync(new URL('../src/auth/admin-context.tsx', import.meta.url), 'utf8');
  assert.match(context, /clearPresentationSample: \(\) =>\s*setState\(\(prev\) => \(prev\.review\.presentation\.sampleData \?/);
});

test('presentation page: only View full application and View all officer notes (no manage buttons)', () => {
  const view = read('presentation-view.tsx');
  for (const label of ['Adjust Collateral', 'Manage Credit Approval', 'View Credit Approval', 'Manage Pre-Screening']) assert.ok(!view.includes(label), label);
  assert.doesNotMatch(view, /manageLinks|hideFullApplication|reports=\{/);
});

test('no Additional Files (removed 2026-12-02)', () => {
  const sections = read('presentation-sections.tsx');
  assert.doesNotMatch(sections, /Additional Files|presentation-attachments|attachments/);
});

test('Staged flow (2026-12-10): attendees → Proceed → vote → Legal Notes → Minutes & Directives and the Result; views in the floating settings', () => {
  const card = read('presentation-decision.tsx');
  const view = read('presentation-view.tsx');
  const sections = read('presentation-sections.tsx');
  const state = read('presentation-state.ts');
  const options = read('presentation-options.ts');
  // One screen, the stages in turn.
  assert.match(state, /export function presentationStage\(draft: PresentationDraft\): PresentationStage \{/);
  assert.match(state, /if \(!draft\.sentToVoteAt\) return 'attendees';\s*if \(!allVoted\(draft\)\) return 'voting';\s*if \(!draft\.legalNotesSubmittedAt\) return 'legal-notes';\s*return 'result';/);
  // Proceed on the Voting card (attendees set only before it); Submit on the Legal Notes.
  assert.match(sections, /disabled=\{!canSendToVote\(draft\)\}\s*onClick=\{onSendToVote\}/);
  assert.match(sections, /disabled=\{!canSubmitLegalNotes\(draft\)\}\s*onClick=\{onSubmitLegalNotes\}/);
  assert.match(sections, /onRemove=\{settingAttendees \?/);
  assert.match(sections, /\{ id: 'presentation-legal-notes', label: 'Legal Notes' \},\s*\{ id: 'presentation-minutes', label: 'Minutes & Directives' \}/);
  // The floating settings' views: Voters View / Admin View while voting; Legal View.
  // The floating settings' process views (2026-12-10): Admin · Attendees · Voting · Legal Notes ·
  // Minutes & Directives; each process only in its own view; a later view finishes the steps before it.
  assert.match(view, /const \[view, setView\] = useState<PresentationProcessView>\('admin'\);/);
  for (const label of ["'Admin View'", "'Add Attendees View'", "'Voting View'", "'Legal Notes View'", "'Minutes & Directives View'"]) assert.ok(view.includes(`label: ${label}`), label);
  assert.match(view, /if \(option\.complete && !draft\.decision\) completePresentationThrough\(option\.complete, officer\);/);
  assert.match(view, /view === 'voting' && votingOpen\(draft\) \? \(\s*<PresentationVoterCard/);
  assert.match(view, /const showResult = stage === 'decided' \|\| \(stage === 'result' && view === 'minutes'\);/);
  assert.match(sections, /const settingAttendees = editable && stage === 'attendees' && view === 'attendees';/);
  assert.match(sections, /const writingLegalNotes = editable && view === 'legal' && !draft\.legalNotesSubmittedAt;/);
  assert.match(sections, /const writingMinutes = editable && stage === 'result' && view === 'minutes';/);

  // The Result: Approve → Reviews and Approval; Disapprove → Negative List; Defer → three ways on.
  assert.match(card, /primary=\{\{ label: 'Approve', onClick: \(\) => onDecide\('approved', ''\) \}\}/);
  assert.match(card, /secondary=\{\{ label: 'Disapprove', tone: 'destructive', onClick: \(\) => setAsking\('disapproved'\) \}\}/);
  assert.match(card, /label: 'Defer', tone: 'neutral'[\s\S]{0,80}onClick: \(\) => setAsking\('deferred'\)/);
  assert.match(options, /'requirement-checklist': 'Proceed to Requirement Checklist',\s*'credit-approval': 'Proceed to Credit Approval',\s*'negative-list': 'Add to Negative List',/);
  assert.match(view, /if \(decision === 'approved'\) router\.push\(paths\.admin\.reviewsApproval\(applicantId\)\);/);
  assert.match(view, /router\.push\(action === 'credit-approval' \? paths\.admin\.creditApproval\(applicantId\) : paths\.admin\.requirementChecklist\(applicantId\)\)/);
  // No CRECOM / EXECOM escalation any more.
  assert.doesNotMatch(card + view, /Proceed to CRECOM|Proceed to EXECOM|escalatePresentation|PresentationDecisionCard/);
  const context = readFileSync(new URL('../src/auth/admin-context.tsx', import.meta.url), 'utf8');
  assert.match(context, /sendPresentationToVote: \(by\) =>[\s\S]{0,120}if \(!canSendToVote\(current\)\) return prev;/);
  assert.match(context, /submitPresentationLegalNotes: \(by\) =>[\s\S]{0,120}if \(!canSubmitLegalNotes\(current\)\) return prev;/);
  assert.match(context, /if \(presentationStage\(current\) !== 'result' \|\| current\.decision\) return prev;/);
  assert.match(context, /presentation: restartPresentation\(current, action, now, by\)/);
  assert.match(context, /if \(!votingOpen\(current\)\) return prev;/);
  assert.doesNotMatch(context, /escalatePresentation|declinePresentation/);
});
