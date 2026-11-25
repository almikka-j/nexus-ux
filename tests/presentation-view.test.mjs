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

test('sections: numbered reports with Present / Present all, the file, minutes & directives, then voting', () => {
  const sections = read('presentation-sections.tsx');
  const order = ['id="presentation-reports"', 'id="presentation-file"', 'id="presentation-minutes"', 'id="presentation-attendees"'].map((id) => sections.indexOf(id));
  assert.ok(order.every((index, i) => index > 0 && (i === 0 || index > order[i - 1])), JSON.stringify(order));
  assert.match(sections, /title="Voting"/);
  // The 11 reports in two groups, numbered; Present opens the presenter at that report, Present all at the first.
  for (const label of ['Initial Credit Checking', 'Call Report', 'Credit Investigation Report', 'Appraisal Report', 'Financial Evaluation Report', 'Bank Statement Analysis', 'Credit Score', 'CIC Check', 'CMAP Check', 'NFIS/BAP Check', 'Loandex Check'])
    assert.ok(sections.includes(`label: '${label}'`), label);
  assert.match(sections, /\['Credit Evaluation', 'Bureau and Database Checks'\]/);
  assert.match(sections, /onClick=\{\(\) => setPresenting\(0\)\}/);
  assert.match(sections, /onClick=\{\(\) => setPresenting\(report\.number - 1\)\}/);
  assert.match(sections, /<PresentationPresenterDialog reports=\{reports\} index=\{presenting\}/);
  // Voting progress / result: approved, declined, not yet.
  assert.match(sections, /label=\{`\$\{voting\.declined\} declined`\}/);
  assert.match(sections, /\['Attendee', 'Availability', 'Vote', 'Last update', 'Remarks'\]/);
  assert.match(sections, /<StatusBadge tone="neutral" label="Not required" \/>/);
  assert.match(sections, /saveLabel="Add Attendee"/);
  assert.match(sections, /confirmDialogActionToneSx\.default/);
});

test('presenter: full-screen modal, one report at a time with Previous / Next', () => {
  const dialog = read('presentation-presenter-dialog.tsx');
  assert.match(dialog, /<Dialog open=\{open\} onClose=\{onClose\} fullScreen/);
  assert.match(dialog, /component="iframe"/);
  assert.match(dialog, /onIndex\(index - 1\)/);
  assert.match(dialog, /onIndex\(index \+ 1\)/);
  assert.match(dialog, /event\.key === 'ArrowRight'/);
  // The admin layout drops its chrome inside a frame.
  const layout = readFileSync(new URL('../src/layouts/admin/layout.tsx', import.meta.url), 'utf8');
  assert.match(layout, /setEmbedded\(window\.self !== window\.top\)/);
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
