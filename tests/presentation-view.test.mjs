import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../src/sections/admin/presentation/${path}`, import.meta.url), 'utf8');

test('manager page: notice until the Credit Approval is approved; inputs only after', () => {
  const view = read('presentation-view.tsx');
  assert.match(view, /status === 'not-ready' && \(\s*<AdminNotice tone="info" title="Available once the Credit Approval is approved">/);
  assert.match(view, /const editable = status !== 'not-ready';/);
  assert.match(view, /reviewStep="presentation"/);
  // Mark as presented only while preparing, disabled until nothing is missing — no "missing" notice.
  assert.match(view, /status === 'preparing'\s*\?\s*\{\s*label: 'Mark as Presented'/);
  assert.match(view, /disabled: missing\.length > 0,/);
  assert.doesNotMatch(view, /Complete before/);
  // Sample data from the page actions.
  assert.match(view, /fillPresentationSample\(officer\)/);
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
