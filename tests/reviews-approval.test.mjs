import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const dir = 'src/sections/admin/reviews-approval';

test('Reviews and Approval is a step between Presentation and Legal: nav, path, list, page', () => {
  const nav = read('src/layouts/admin/config-nav-admin.tsx');
  const at = (title) => nav.indexOf(`title: '${title}'`);
  assert.ok(at('Presentation') < at('Reviews and Approval') && at('Reviews and Approval') < at('Legal'));
  assert.match(nav, /path: paths\.admin\.applicationsByStep\('reviewsApproval'\)/);
  assert.match(nav, /'reviews-and-approval': 'reviewsApproval',/);
  assert.match(read('src/routes/paths.ts'), /reviewsApproval: \(id: string\) => `\/admin\/applications\/\$\{id\}\/reviews-and-approval`/);
  const list = read('src/sections/admin/application-list-view.tsx');
  assert.match(list, /'presentation',\n  'reviewsApproval',\n  'legal',\n\];/);
  assert.match(list, /reviewsApproval: paths\.admin\.reviewsApproval,/);
  const page = 'src/app/admin/applications/[id]/reviews-and-approval/page.tsx';
  assert.ok(existsSync(new URL(`../${page}`, import.meta.url)));
  assert.match(read(page), /<ReviewsApprovalView \/>/);
});

test('the page shows the Presentation decision, votes and Legal Notes (read-only)', () => {
  const view = read(`${dir}/reviews-approval-view.tsx`);
  assert.match(view, /title="Presentation Decision"/);
  assert.match(view, /<PresentationVotes draft=\{presentation\}/);
  assert.match(view, /title="Legal Notes"/);
  assert.doesNotMatch(view, /RichTextField|onChange/);
});
