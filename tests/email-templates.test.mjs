import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

function load() {
  const source = readFileSync(new URL('../src/sections/admin/email-templates/approval-reminder-templates.ts', import.meta.url), 'utf8');
  const exports = {};
  runInNewContext(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, { exports, Date });
  return exports;
}

test('per-application reminder names the application, the wait and the review link', () => {
  const { buildSingleReminderEmail, SINGLE_REMINDER_SAMPLE } = load();
  const email = buildSingleReminderEmail(SINGLE_REMINDER_SAMPLE);
  assert.match(email.subject, /PGFC-000142/);
  assert.match(email.subject, /pending 8 days/);
  assert.match(email.html, /Hi Jaime Reyes/);
  assert.match(email.html, /href="https:\/\/lms\.pgfinance\.example\/admin\/report-approvals"/);
  assert.match(email.html, /Data Privacy Act of 2012/);
  // The real PG Finance logo (PNG — email clients don't show SVG) in a white header.
  // Navy header like the report pages, with the white logo; colour logo + © in the footer.
  assert.match(email.html, /<img src="\/logo\/logo-full-white\.png" width="168" height="32" alt="PG Finance"/);
  assert.match(email.html, /<img src="\/logo\/logo-full\.png" width="96" height="18"/);
  assert.match(email.html, /&copy; \d{4} PG Finance\. All rights reserved\./);
});

test('grouped reminder lists every application with its own review link', () => {
  const { buildDigestReminderEmail, DIGEST_REMINDER_SAMPLE } = load();
  const email = buildDigestReminderEmail(DIGEST_REMINDER_SAMPLE);
  assert.equal(email.subject, '4 applications are waiting for your approval');
  for (const application of DIGEST_REMINDER_SAMPLE.applications) assert.ok(email.html.includes(application.borrowerName));
  assert.equal(email.html.match(/Review &rsaquo;/g).length, 4);
});

test('the copyable source keeps the merge tags, and data is escaped', () => {
  const { buildSingleReminderEmail, SINGLE_REMINDER_TAGS, SINGLE_REMINDER_SAMPLE } = load();
  assert.match(buildSingleReminderEmail(SINGLE_REMINDER_TAGS).html, /\{\{borrower_name\}\}/);
  const email = buildSingleReminderEmail({ ...SINGLE_REMINDER_SAMPLE, borrowerName: '<b>X</b>' });
  assert.match(email.html, /&lt;b&gt;X&lt;\/b&gt;/);
});

test('the page shows one template at a time, picked from the list, full width', () => {
  const view = readFileSync(new URL('../src/sections/admin/email-templates/email-templates-view.tsx', import.meta.url), 'utf8');
  assert.match(view, /<AdminSectionNav items=\{NAV_ITEMS\} title="Approval reminders" value=\{selectedId\} onSelect=\{setSelectedId\} \/>/);
  assert.match(view, /<TemplateCard key=\{selected\.id\} template=\{selected\} \/>/);
  assert.match(view, /<Container maxWidth=\{false\}/);
  const nav = readFileSync(new URL('../src/components/admin-ui/admin-section-nav.tsx', import.meta.url), 'utf8');
  assert.match(nav, /if \(onSelect\) \{\s*onSelect\(id\);\s*return;/);
});
