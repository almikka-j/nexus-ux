import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../src/sections/admin/presentation/${path}`, import.meta.url), 'utf8');

test('manager page: notice until the Credit Approval is approved; inputs only after', () => {
  const view = read('presentation-view.tsx');
  // No notice before approval (removed 2026-11-26); the page is read-only then.
  assert.doesNotMatch(view, /Available once the Credit Approval is approved/);
  // By the Presentation the Application Profile must be 100%: Mark as presented waits for it, and sample data completes it.
  assert.match(view, /\.\.\.\(profileComplete \? \[\] : \['Application Profile \(100%\)'\]\)/);
  assert.match(view, /if \(!profileComplete\) \{[\s\S]*setApplicationProfile\(\(current\) => \(\{ \.\.\.sample, audit: current\.audit \}\)\);/);
  assert.match(view, /const editable = status !== 'not-ready';/);
  assert.match(view, /reviewStep="presentation"/);
  // Mark as presented only while preparing, disabled until nothing is missing — no "missing" notice.
  assert.match(view, /status === 'preparing'\s*\?\s*\{\s*label: 'Mark as Presented'/);
  assert.match(view, /disabled: missing\.length > 0,/);
  assert.doesNotMatch(view, /Complete before/);
  // Sample data from the page actions.
  assert.match(view, /fillPresentationSample\(officer\);/);
  // Status: required committee and "Approved n of m present".
  assert.match(view, /\['Required Committee', committeeLabel\(committee\)\]/);
  assert.match(view, /`\$\{approved\} of \$\{present\} present`/);
});

test('sections: reports, file, attendees per committee, minutes & directives', () => {
  const sections = read('presentation-sections.tsx');
  const order = ['"Reports to Present"', '"Presentation File"', '"Attendees"', '"Minutes & Directives"'].map((title) => sections.indexOf(`title=${title}`));
  assert.ok(order.every((index, i) => index > 0 && (i === 0 || index > order[i - 1])), JSON.stringify(order));
  assert.match(sections, /\['Attendee', 'Availability', 'Vote', 'Last update', 'Remarks'\]/);
  assert.match(sections, /<StatusBadge tone="neutral" label="Not required" \/>/);
  assert.match(sections, /label=\{`Approved \$\{approved\}\/\$\{present\}`\}/);
  // Add Attendee (Name / Position); only added attendees can be removed, after a confirm (never red).
  assert.match(sections, /saveLabel="Add Attendee"/);
  assert.match(sections, /attendee\.added \? \(/);
  assert.match(sections, /confirmDialogActionToneSx\.default/);
  assert.doesNotMatch(sections, /error\.main|#F04438|destructive/);
  // Reports to present include the bureau checks and the Credit Approval report.
  for (const label of ['CIC check', 'CMAP check', 'NFIS / BAP check', 'Loandex check', 'Credit approval report', 'Bank statement analysis'])
    assert.ok(sections.includes(`'${label}'`), label);
});

test('approver: Report Approvals row and the vote screen', () => {
  const detail = read('presentation-approval-detail-view.tsx');
  assert.match(detail, /title="Request not found"/);
  assert.match(detail, /status !== 'for-approval'/);
  for (const chip of ["'Loan Amount'", "'Committee'", "'Approved'", "'Presented On'"]) assert.ok(detail.includes(`label: ${chip}`), chip);
  // Only the required committee's present attendees can vote; decline needs remarks.
  assert.match(detail, /draft\.attendees\[committee\]\.filter\(\(attendee\) => attendee\.availability === 'present'\)/);
  assert.match(detail, /disabled: !attendeeId \|\| !vote \|\| \(vote === 'declined' && !remarks\.trim\(\)\)/);
  assert.match(detail, /votePresentation\(committee, attendeeId, vote, remarks\)/);
  assert.match(detail, /<PresentationContent[\s\S]*editable=\{false\}/);
  const list = readFileSync(new URL('../src/sections/admin/report-approvals-view.tsx', import.meta.url), 'utf8');
  assert.match(list, /router\.push\(paths\.admin\.reportApprovalsDetail\('presentation'\)\)/);
  const route = readFileSync(new URL('../src/app/admin/report-approvals/[kind]/page.tsx', import.meta.url), 'utf8');
  assert.match(route, /if \(params\.kind === 'presentation'\) return <PresentationApprovalDetailView \/>;/);
});

test('review fix: sample action is gated and cannot wipe a non-sample presentation; a saved vote stays shown', () => {
  const view = read('presentation-view.tsx');
  assert.match(view, /status === 'not-ready'\s*\?\s*\[\]/);
  const context = readFileSync(new URL('../src/auth/admin-context.tsx', import.meta.url), 'utf8');
  assert.match(context, /fillPresentationSample: \(officer\) =>\s*setState\(\(prev\) => \{\s*const committee = prev\.review\.creditApproval\.approvalAuthority;/);
  assert.match(context, /if \(presentationStatus\(prev\.review\.presentation, creditApprovalStatus\(prev\.review\.creditApproval\)\) !== 'preparing' \|\| !committee\) return prev;/);
  assert.match(context, /clearPresentationSample: \(\) =>\s*setState\(\(prev\) => \(prev\.review\.presentation\.sampleData \?/);
  const detail = read('presentation-approval-detail-view.tsx');
  const save = detail.slice(detail.indexOf('const saveVote'), detail.indexOf('return (', detail.indexOf('const saveVote')));
  assert.doesNotMatch(save, /setVote\(''\)|setRemarks\(''\)/);
});

test('before Mark as presented the Vote column reads — (no "No vote yet")', () => {
  const sections = read('presentation-sections.tsx');
  assert.match(sections, /attendee\.availability === 'present' && draft\.presentedAt \? \(\s*<StatusBadge key="vote" tone="neutral" label="No vote yet" \/>/);
});
