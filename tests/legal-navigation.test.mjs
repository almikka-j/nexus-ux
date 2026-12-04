import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('Legal is a step after Presentation: nav, path, list, step maps, page', () => {
  const nav = read('src/layouts/admin/config-nav-admin.tsx');
  assert.ok(nav.indexOf("title: 'Legal'") > nav.indexOf("title: 'Presentation'"));
  assert.match(nav, /path: paths\.admin\.applicationsByStep\('legal'\)/);
  assert.match(read('src/routes/paths.ts'), /legal: \(id: string\) => `\/admin\/applications\/\$\{id\}\/legal`/);
  const list = read('src/sections/admin/application-list-view.tsx');
  assert.match(list, /'reviewsApproval',\n  'legal',\n\];/);
  assert.match(list, /legal: paths\.admin\.legal,/);
  assert.match(read('src/auth/admin-context.tsx'), /\| 'reviewsApproval'\n  \| 'legal';/);
  assert.match(read('src/auth/step-completion.ts'), /legal: \(review\) => review\.legal\.decision === 'docs-in-order'/);
  const page = 'src/app/admin/applications/[id]/legal/page.tsx';
  assert.ok(existsSync(new URL(`../${page}`, import.meta.url)));
  assert.match(read(page), /<LegalView \/>/);
});

test('the context keeps review.legal with guarded actions', () => {
  const context = read('src/auth/admin-context.tsx');
  assert.match(context, /legal: LegalDraft;/);
  assert.match(context, /legal: hydrateLegal\(storedReview\.legal\)/);
  for (const action of ['generateLegalDocument', 'markLegalForSigning', 'uploadSignedLegalDocument', 'decideLegal', 'fillLegalSample', 'clearLegalSample'])
    assert.match(context, new RegExp(`${action}: \\(`), action);
  // Guards: For Signing only once all are generated; upload only while For Signing; a decision only when it can be made.
  assert.match(context, /if \(!allGenerated\(rows\)\) return prev;/);
  assert.match(context, /if \(!doc \|\| doc\.status !== 'for-signing'\) return prev;/);
  assert.match(context, /if \(!canDecide\(decision, rows, remarks, annotation\)\) return prev;/);
});
