import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('creditScoring is a canonical ReviewStep with list label, route, and tone', () => {
  const context = read('src/auth/admin-context.tsx');
  const list = read('src/sections/admin/application-list-view.tsx');
  const tokens = read('src/components/admin-ui/admin-tokens.ts');
  assert.match(context, /export type ReviewStep =[\s\S]*\| 'creditScoring'/);
  assert.match(list, /const STEP_ORDER[\s\S]*'financialEvaluation',[\s\n]*'creditScoring'/);
  assert.match(list, /creditScoring: 'Credit Scoring'/);
  assert.match(list, /creditScoring: paths\.admin\.creditScoring/);
  assert.match(tokens, /creditScoring:\s*'info'/);
});

test('Application menu places Credit Scoring immediately after Financial Evaluation', () => {
  const nav = read('src/layouts/admin/config-nav-admin.tsx');
  assert.match(
    nav,
    /title: 'Financial Evaluation'[\s\S]*?\},\s*\{\s*title: 'Credit Scoring',\s*step: 'creditScoring',\s*path: paths\.admin\.applicationsByStep\('creditScoring'\)/
  );
});

test('active-nav route parsing resolves the per-application Credit Scoring route', () => {
  const nav = read('src/layouts/admin/config-nav-admin.tsx');
  assert.match(nav, /credit-scoring/);
  assert.match(nav, /'credit-scoring': 'creditScoring'/);
});

test('list click-through uses the existing canonical detail route', () => {
  const paths = read('src/routes/paths.ts');
  const list = read('src/sections/admin/application-list-view.tsx');
  assert.match(paths, /creditScoring: \(id: string\) => `\/admin\/applications\/\$\{id\}\/credit-scoring`/);
  assert.match(list, /creditScoring: paths\.admin\.creditScoring/);
});
