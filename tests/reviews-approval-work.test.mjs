import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const dir = 'src/sections/admin/reviews-approval';

test('the Approval Letter is made by the Legal page\'s own generator and table (one process for both)', () => {
  const templates = read('src/sections/admin/legal/legal-templates.ts');
  assert.match(templates, /export const DOCUMENT_TEMPLATES: Record<GeneratedDocKey, LegalTemplate> = \{ \.\.\.LEGAL_TEMPLATES, 'approval-letter': APPROVAL_LETTER \};/);
  const state = read('src/sections/admin/legal/legal-state.ts');
  for (const step of ['generateDoc', 'sendDocForSigning', 'uploadSignedDoc']) assert.match(state, new RegExp(`export function ${step}\\(`), step);
  const context = read('src/auth/admin-context.tsx');
  // Legal and the Approval Letter both call the shared steps.
  assert.match(context, /const next = generateDoc\(doc, fields, new Date\(\)\.toISOString\(\)\);/);
  assert.match(context, /const next = generateDoc\(current\.approvalLetter, fields, new Date\(\)\.toISOString\(\)\);/);
  assert.match(context, /sendDocForSigning\(current\.approvalLetter/);
  assert.match(context, /uploadSignedDoc\(current\.approvalLetter/);
  const view = read(`${dir}/reviews-approval-view.tsx`);
  assert.match(view, /<LegalDocumentsTable\s+id="reviews-approval-letter"\s+title="Approval Letter"/);
  assert.match(view, /const legalContext = useLegalContext\(\);/);
  assert.match(read('src/sections/admin/legal/legal-view.tsx'), /const context = useLegalContext\(\);/);
});

test('Collateral Amendments: Add Collateral → For Client Agreement; Remove while pending; the Decision settles them', () => {
  const card = read(`${dir}/reviews-approval-collateral.tsx`);
  assert.match(card, /saveLabel="Add Collateral"/);
  for (const label of ['label="Type"', 'label="TCT / Ref. No."', 'label="Market Value"', 'label="Province"', 'label="City / Municipality"', 'label="Barangay"', 'label="Zip Code"'])
    assert.ok(card.includes(label), label);
  assert.doesNotMatch(card, /onDecide/);
  // Edit opens in a row right under its line (full width), with Cancel / Save Changes.
  assert.match(card, /item\.status === 'pending' && \(\s*<Stack[\s\S]{0,300}aria-label=\{`Edit \$\{item\.refNo\}`\}[\s\S]{0,200}onClick=\{\(\) => setEditing\(\{ id: item\.id, entry: fromItem\(item\) \}\)\}/);
  assert.match(card, /open && editing && \(\s*<AdminTableEditRow\s+key=\{`\$\{item\.id\}-edit`\}\s+colSpan=\{COLUMNS\}/);
  assert.match(card, /\.\.\.\(open && adminTableEditingRowSx\)/);
  assert.match(card, /sx=\{adminRowIconButtonSx\}/);
  assert.match(card, /onUpdate\(item\.id, toSaved\(editing\.entry\)\)/);
  assert.match(card, /hasLocation\(entry\.type\) && \(/);
  assert.match(read('src/auth/admin-context.tsx'), /updateCollateralAmendment: \(id, entry\) =>[\s\S]{0,300}item\.id === id && item\.status === 'pending'/);
  const state = read(`${dir}/reviews-approval-state.ts`);
  assert.match(state, /rejected: \{ label: 'Amendment Rejected', tone: 'error' \}/);
  assert.match(read('src/auth/admin-context.tsx'), /reviewsApproval: hydrateReviewsApproval\(storedReview\.reviewsApproval\)/);
});

test('Decision: Proceed to Legal (letter generated; pending collateral agreed), Revise Credit Approval (Returned to the officer), Amendment Rejected', () => {
  const card = read(`${dir}/reviews-approval-decision.tsx`);
  assert.match(card, /primary=\{\{ label: 'Proceed to Legal', onClick: \(\) => onDecide\('proceed-legal', ''\), disabled: !ready \}\}/);
  assert.match(card, /label: 'Revise Credit Approval'[\s\S]{0,140}setAsking\('revise-credit-approval'\)/);
  assert.match(card, /label: 'Amendment Rejected'[\s\S]{0,80}setAsking\('amendment-rejected'\) \}/);
  assert.doesNotMatch(card, /disabled: !pending/);
  assert.doesNotMatch(read('src/auth/admin-context.tsx'), /if \(!pending\.length\) return prev;/);
  assert.match(card, /disabled=\{!reason\.trim\(\)\}/);
  const context = read('src/auth/admin-context.tsx');
  assert.match(context, /if \(!canProceedToLegal\(current\)\) return prev;/);
  assert.match(context, /item\.status === 'pending' \? \{ \.\.\.item, status: 'agreed' as const/);
  assert.match(context, /item\.status === 'pending' \? \{ \.\.\.item, status: 'rejected' as const, remarks: reason/);
  assert.match(context, /decision: 'returned' as const,\s*decisionRemarks: `Revision requested in Reviews and Approval: \$\{reason\}`/);
  assert.match(read('src/auth/step-completion.ts'), /reviewsApproval: \(review\) => review\.reviewsApproval\?\.decision === 'proceed-legal'/);
  const view = read(`${dir}/reviews-approval-view.tsx`);
  assert.match(view, /if \(decision === 'proceed-legal'\) router\.push\(paths\.admin\.legal\(/);
});

test('Email Templates: the client\'s Loan approval email (Approval Letter attached; additional collateral when needed)', () => {
  const templates = read('src/sections/admin/email-templates/approval-reminder-templates.ts');
  assert.match(templates, /export function buildLoanApprovalEmail\(data: LoanApprovalData\)/);
  assert.match(templates, /\$\{extra \? detailRow\('Additional Collateral Needed', extra, true\) : ''\}/);
  assert.match(templates, /CLIENT_NOTE\)/);
  const view = read('src/sections/admin/email-templates/email-templates-view.tsx');
  assert.match(view, /id: 'template-loan-approval'/);
  assert.match(view, /\{template\.attachment && <FieldTableRow pairs=\{\[\['Attachment', template\.attachment\]\]\} \/>\}/);
});

test('Reviews and Approval: Approval Letter, Collateral Amendments (optional), Decision; no Inform Borrower card; reports as buttons', () => {
  const view = read(`${dir}/reviews-approval-view.tsx`);
  const at = (text) => view.indexOf(text);
  assert.ok(at('<LegalDocumentsTable') < at('<CollateralAmendmentsCard') && at('<CollateralAmendmentsCard') < at('<ReviewsApprovalDecisionCard'));
  assert.doesNotMatch(view, /InformBorrower|informBorrower/);
  // The Presentation and the Credit Approval open as report buttons, not cards (2026-12-03).
  assert.doesNotMatch(view, /<PresentationVotes|id="reviews-approval-votes"|id="reviews-approval-legal-notes"/);
  assert.match(view, /label: 'Presentation report'[\s\S]{0,140}href: paths\.admin\.presentationResult\(/);
  assert.match(view, /label: 'Credit approval report'[\s\S]{0,140}href: paths\.admin\.creditApprovalResult\(/);
  assert.match(read(`${dir}/reviews-approval-state.ts`), /export const canProceedToLegal = \(draft: ReviewsApprovalDraft\) => letterReady\(draft\);/);
  assert.match(read(`${dir}/reviews-approval-collateral.tsx`), /subtitle="Optional — only when the approval needs additional collateral\./);
  // The sample leaves the Decision to make, with additional collateral pending.
  const sample = read(`${dir}/sample-reviews-approval.ts`);
  // Five additional collateral, all For Client Agreement (three Real Estate with location parts).
  assert.equal((sample.match(/refNo: '/g) ?? []).length, 5);
  assert.match(sample, /status: 'pending',/);
  assert.match(sample, /locationParts: parts/);
  assert.match(sample, /decision: '',/);
  const result = read('src/sections/admin/presentation/presentation-result-view.tsx');
  for (const title of ['Decision', 'Votes', 'Minutes & Directives', 'Legal Notes']) assert.ok(result.includes(`title="${title}"`), title);
  assert.match(read('src/routes/paths.ts'), /presentationResult: \(id: string\) => `\/admin\/applications\/\$\{id\}\/presentation\/result`/);
});
