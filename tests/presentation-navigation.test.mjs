import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('Presentation is a step after Credit Approval: nav, path, list, page', () => {
  const nav = read('src/layouts/admin/config-nav-admin.tsx');
  assert.ok(nav.indexOf("title: 'Presentation'") > nav.indexOf("title: 'Credit Approval'"));
  assert.match(nav, /path: paths\.admin\.applicationsByStep\('presentation'\)/);
  const paths = read('src/routes/paths.ts');
  assert.match(paths, /presentation: \(id: string\) => `\/admin\/applications\/\$\{id\}\/presentation`/);
  assert.match(paths, /'credit-approval' \| 'financial-report' \| 'presentation'/);
  const list = read('src/sections/admin/application-list-view.tsx');
  assert.match(list, /'creditApproval',\n  'presentation',\n  'reviewsApproval',\n  'legal',\n\];/);
  assert.match(list, /presentation: paths\.admin\.presentation,/);
  assert.match(read('src/auth/admin-context.tsx'), /\| 'creditApproval'\n  \| 'presentation'\n  \| 'reviewsApproval'\n  \| 'legal';/);
  const page = 'src/app/admin/applications/[id]/presentation/page.tsx';
  assert.ok(existsSync(new URL(`../${page}`, import.meta.url)));
  assert.match(read(page), /<PresentationView \/>/);
});

test('the context keeps review.presentation with its actions', () => {
  const context = read('src/auth/admin-context.tsx');
  assert.match(context, /presentation: PresentationDraft;/);
  assert.doesNotMatch(context, /markPresented/);
  assert.match(context, /presentation: hydratePresentation\(storedReview\.presentation\)/);
  for (const action of ['setPresentation', 'setPresentationAttendee', 'addPresentationAttendee', 'removePresentationAttendee', 'votePresentation', 'fillPresentationSample', 'clearPresentationSample'])
    assert.match(context, new RegExp(`${action}: \\(`), action);
});

test('Back returns to the step list (intake steps to Account Solicitation)', () => {
  const header = read('src/sections/admin/application-review-header.tsx');
  assert.match(header, /const INTAKE_STEPS: ReviewStep\[\] = \['creditChecking', 'callReport', 'requirementChecklist'\];/);
  assert.match(header, /reviewStep && !INTAKE_STEPS\.includes\(reviewStep\) \? paths\.admin\.applicationsByStep\(reviewStep\) : paths\.admin\.accountSolicitation/);
  assert.match(header, /href=\{listHref\}/);
});
