import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('Negative List (2026-12-10): a normal listing with the process each applicant was rejected in', () => {
  const view = read('src/sections/admin/negative-list-view.tsx');
  assert.match(view, /<AdminTableCard>/);
  for (const column of ['Applicant', 'Process', 'Outcome', 'Reason', 'Recorded By', 'Recorded On']) assert.ok(view.includes(`>${column}</TableCell>`), column);
  assert.match(view, /NEGATIVE_LIST_PROCESS_COPY\[entry\.process \?\? 'reconsideration'\]/);
  assert.match(view, /label: 'Fill with Sample Data'/);
  const copy = read('src/sections/admin/negative-list.ts');
  for (const label of ["label: 'Reconsideration'", "label: 'Presentation'", "label: 'Reviews and Approval'"]) assert.ok(copy.includes(label), label);
  // Every writer records where it happened.
  assert.match(read('src/sections/admin/reconsideration-view.tsx'), /process: 'reconsideration', outcome: 'Not Approved — Client Notified'/);
  const presentation = read('src/sections/admin/presentation/presentation-view.tsx');
  assert.match(presentation, /process: 'presentation', outcome: 'Disapproved'/);
  assert.match(presentation, /process: 'presentation', outcome: 'Deferred — Added to Negative List'/);
  assert.match(read('src/sections/admin/reviews-approval/reviews-approval-view.tsx'), /process: 'reviews-approval', outcome: 'Client Declined'/);
  const context = read('src/auth/admin-context.tsx');
  assert.match(context, /process\?: NegativeListProcess;/);
  assert.match(context, /fillNegativeListSample: \(\) =>/);
  assert.match(context, /clearNegativeListSample: \(\) => setState\(\(prev\) => \(\{ \.\.\.prev, negativeList: prev\.negativeList\.filter\(\(item\) => !item\.sample\) \}\)\)/);
});
