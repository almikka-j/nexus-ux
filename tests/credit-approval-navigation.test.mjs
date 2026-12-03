import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('creditApproval is a canonical ReviewStep with list label, route, and tone', () => {
  const context = read('src/auth/admin-context.tsx');
  const list = read('src/sections/admin/application-list-view.tsx');
  const tokens = read('src/components/admin-ui/admin-tokens.ts');
  const profile = read('src/sections/admin/applicant-profile-view.tsx');
  assert.match(context, /export type ReviewStep =[\s\S]*\| 'creditScoring'[\s\n]*\| 'creditApproval'[\s\n]*\| 'presentation'[\s\n]*\| 'reviewsApproval'[\s\n]*\| 'legal';/);
  assert.match(list, /const STEP_ORDER[\s\S]*'creditScoring',[\s\n]*'creditApproval'/);
  assert.match(list, /creditApproval: 'Credit Approval'/);
  assert.match(list, /creditApproval: paths\.admin\.creditApproval/);
  assert.match(profile, /creditApproval: 'Credit Approval'/);
  assert.match(tokens, /creditApproval:\s*'\w+'/);
});

test('Application menu places Credit Approval immediately after Credit Scoring', () => {
  const nav = read('src/layouts/admin/config-nav-admin.tsx');
  assert.match(
    nav,
    /title: 'Credit Scoring'[\s\S]*?\},\s*\{\s*title: 'Credit Approval',\s*step: 'creditApproval',\s*path: paths\.admin\.applicationsByStep\('creditApproval'\)/
  );
  assert.match(nav, /\|credit-approval\|presentation\|reviews-and-approval\|legal\)\$/);
  assert.match(nav, /'credit-approval': 'creditApproval'/);
});

test('the per-application route renders the Credit Approval view', () => {
  const paths = read('src/routes/paths.ts');
  const page = read('src/app/admin/applications/[id]/credit-approval/page.tsx');
  assert.match(paths, /creditApproval: \(id: string\) => `\/admin\/applications\/\$\{id\}\/credit-approval`/);
  assert.match(page, /title: 'Credit Approval \| HHC LMS Admin'/);
  assert.match(page, /<CreditApprovalView \/>/);
});

test('the report has its own result page, opened from the preview', () => {
  const paths = read('src/routes/paths.ts');
  const page = read('src/app/admin/applications/[id]/credit-approval/result/page.tsx');
  const view = read('src/sections/admin/credit-approval/credit-approval-result-view.tsx');
  const dialog = read('src/sections/admin/credit-approval/credit-approval-preview-dialog.tsx');
  assert.match(paths, /creditApprovalResult: \(id: string\) => `\/admin\/applications\/\$\{id\}\/credit-approval\/result`/);
  assert.match(page, /title: 'Credit Approval Report \| HHC LMS Admin'/);
  assert.match(page, /<CreditApprovalResultView \/>/);
  assert.match(view, /<ResultPageHeader title="Credit Approval Report"/);
  assert.match(view, /<CreditApprovalDocument \/>/);
  assert.match(dialog, /window\.open\(\s*paths\.admin\.creditApprovalResult\(/);
  assert.match(dialog, /<CreditApprovalDocument \/>/);
});

test('CI, Financial Evaluation and Credit Scoring each have a report page for the assessment View buttons', () => {
  const paths = read('src/routes/paths.ts');
  for (const [key, slug, title, view, file, body] of [
    ['creditInvestigationResult', 'credit-investigation', 'Credit Investigation Report', 'CreditInvestigationResultView', 'src/sections/admin/credit-investigation/ci-report-result-view.tsx', /<CiReportPreview/],
    ['financialEvaluationResult', 'financial-evaluation', 'Financial Evaluation Report', 'FinancialEvaluationResultView', 'src/sections/admin/financial-evaluation-result-view.tsx', /<FinancialStatementReportContent \/>[\s\S]*<FinancialHighlightsReportContent \/>[\s\S]*<CashFlowStatementReportContent \/>/],
    ['creditScoringResult', 'credit-scoring', 'Credit Scoring Report', 'CreditScoringResultView', 'src/sections/admin/credit-scoring/credit-scoring-result-view.tsx', /<CreditScoringReport report=/],
  ]) {
    // CI's takes an optional report type (?type=) — an officer can do both reports.
    assert.match(paths, new RegExp(`${key}: \\(id: string(, type\\?: [^)]+)?\\) =>\\s+\`/admin/applications/\\$\\{id\\}/${slug}/result`), key);
    const page = read(`src/app/admin/applications/[id]/${slug}/result/page.tsx`);
    assert.match(page, new RegExp(`title: '${title} \\| HHC LMS Admin'`));
    assert.match(page, new RegExp(`<${view} />`));
    const source = read(file);
    assert.match(source, new RegExp(`<ResultPageHeader title="${title}"`));
    assert.match(source, body);
  }
});
