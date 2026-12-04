import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const dir = 'src/sections/admin/reviews-approval';

test('the Approval Letter: PGFC\'s letter auto-populated; View and Download (no Generate, no DOCX); For Signing → Upload Signed; the Legal page untouched', () => {
  const templates = read('src/sections/admin/legal/legal-templates.ts');
  assert.match(templates, /export const DOCUMENT_TEMPLATES: Record<GeneratedDocKey, LegalTemplate> = \{ \.\.\.LEGAL_TEMPLATES, 'approval-letter': APPROVAL_LETTER \};/);
  assert.match(templates, /f\('security', 'Security', undefined, \{ span: 12, kind: 'html' \}\)/);
  const fields = read(`${dir}/approval-letter.ts`);
  // From the Credit Approval (Facility, Final Recommended Amount, Term, legal documents) and the Appraisal Reports (TCTs).
  assert.match(fields, /facility: clean\(creditApproval\.facilityEdits\.Facility\)/);
  assert.match(fields, /amount: clean\(report\?\.recommendation\.loanAmount\)/);
  assert.match(fields, /owner: clean\(estate\.registeredOwner\)/);
  assert.match(fields, /lotArea: clean\(title\.areaSize\)/);
  const card = read(`${dir}/reviews-approval-letter.tsx`);
  assert.match(card, />\s*View\s*<\/Button>/);
  assert.match(card, />\s*Download\s*<\/Button>/);
  assert.doesNotMatch(card, /DOCX|Generate/);
  assert.match(card, /For Document Signing/);
  assert.match(card, /Upload Signed/);
  const context = read('src/auth/admin-context.tsx');
  assert.match(context, /sendLetterForSigning\(current\.approvalLetter, fields/);
  assert.match(context, /uploadSignedDoc\(current\.approvalLetter/);
  assert.doesNotMatch(context, /generateApprovalLetter/);
  const view = read(`${dir}/reviews-approval-view.tsx`);
  assert.match(view, /<ApprovalLetterCard/);
  assert.doesNotMatch(view, /LegalDocumentsTable/);
  // The Legal page keeps its own table, Generate and preview.
  assert.match(read('src/sections/admin/legal/legal-sections.tsx'), /Generate/);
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

test("Client's Response (its own card: Accept, Defer, Decline) and the Decision (Proceed to Legal, Revise Credit Approval loops, Amendment Rejected)", () => {
  const card = read(`${dir}/reviews-approval-decision.tsx`);
  // The client's decision (2026-12-04): its own card with the checklist; the Decision card is buttons only.
  assert.match(card, /export function ClientDecisionCard\(/);
  assert.match(card, /<AdminCardHeading\s+title="Client's Decision"/);
  assert.match(card, /'& > \.MuiStack-root:first-of-type': \{ alignItems: \{ sm: 'center' \}/);
  assert.match(card, /\{ value: 'accepted', label: 'Accepted' \},\s*\{ value: 'deferred', label: 'Deferred' \},\s*\{ value: 'declined', label: 'Declined' \}/);
  // Joined buttons right of the title (AdminChoiceTabs in the heading's action).
  assert.match(card, /action=\{[\s\S]{0,160}<AdminChoiceTabs\s+value=\{draft\.clientResponse\}\s+options=\{RESPONSE_OPTIONS\}/);
  assert.match(card, /const next = picked === draft\.clientResponse \? '' : picked;\s*if \(next === 'deferred' \|\| next === 'declined'\) setResponding\(next\);\s*else onRespond\(next, ''\);/);
  assert.match(card, /export function ReviewsApprovalDecisionCard\(/);
  assert.match(card, /primary=\{\{ label: 'Proceed to Legal', onClick: \(\) => onDecide\('proceed-legal', ''\), disabled: !ready \|\| revisionPending \}\}/);
  // Revise Credit Approval (2026-12-04): beside the Credit approval report in the Application Details card, not in the Decision card.
  assert.doesNotMatch(card, /label: 'Revise Credit Approval'/);
  assert.match(card, /label: 'Amendment Rejected'[\s\S]{0,80}setAsking\('amendment-rejected'\)/);
  assert.match(card, /disabled=\{!reason\.trim\(\)\}/);
  assert.match(read('src/auth/admin-context.tsx'), /respondReviewsApprovalClient: \(response, remarks, by\) =>[\s\S]{0,300}if \(!canRespond\(current\) \|\| \(needsReason && !reason\)\) return prev;/);
  const state = read(`${dir}/reviews-approval-state.ts`);
  assert.match(state, /export const canProceedToLegal = \(draft: ReviewsApprovalDraft\) => letterSigned\(draft\) && draft\.clientResponse === 'accepted';/);
  const context = read('src/auth/admin-context.tsx');
  assert.match(context, /if \(!canProceedToLegal\(current\)\) return prev;/);
  assert.match(context, /item\.status === 'pending' \? \{ \.\.\.item, status: 'agreed' as const/);
  assert.match(context, /item\.status === 'pending' \? \{ \.\.\.item, status: 'rejected' as const, remarks: reason/);
  // The loop: Credit Approval Returned, a fresh Presentation, this step started over (the round kept).
  assert.match(context, /decision: 'returned' as const,\s*decisionRemarks: `Revision requested in Reviews and Approval: \$\{reason\}`/);
  assert.match(context, /presentation: createInitialPresentation\(\),\s*reviewsApproval: restartForRevision\(current, reason, now, by\)/);
  assert.match(state, /revisions: \[\.\.\.draft\.revisions, \{ reason, requestedAt: now, requestedBy: by \}\]/);
  assert.match(read('src/auth/step-completion.ts'), /reviewsApproval: \(review\) => review\.reviewsApproval\?\.decision === 'proceed-legal'/);
  const view = read(`${dir}/reviews-approval-view.tsx`);
  assert.match(view, /if \(decision === 'proceed-legal'\) router\.push\(paths\.admin\.legal\(id\)\);/);
  assert.match(view, /label: 'Credit approval report'[\s\S]{0,200}\.\.\.\(canRevise \? \[\{ label: 'Revise Credit Approval', icon: 'solar:pen-new-square-bold-duotone', onClick: \(\) => setRevising\(true\) \}\] : \[\]\)/);
  assert.match(view, /decideReviewsApproval\('revise-credit-approval', remarks, officer\);\s*router\.push\(paths\.admin\.creditApproval\(/);
  assert.match(view, /const revisionPending = draft\.revisions\.length > 0 && presentation\.decision !== 'proceed';/);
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

test('Reviews and Approval: Approval Letter, Collateral Amendments (optional), Client\'s Decision, Decision; no Inform Borrower card; reports as buttons', () => {
  const view = read(`${dir}/reviews-approval-view.tsx`);
  const at = (text) => view.indexOf(text);
  const order = ['<ApprovalLetterCard', '<CollateralAmendmentsCard', '<ClientDecisionCard', '<ReviewsApprovalDecisionCard'].map(at);
  assert.ok(order.every((value, index) => value > 0 && (index === 0 || value > order[index - 1])), String(order));
  assert.doesNotMatch(view, /InformBorrower|informBorrower/);
  // The Presentation and the Credit Approval open as report buttons, not cards (2026-12-03).
  assert.doesNotMatch(view, /<PresentationVotes|id="reviews-approval-votes"|id="reviews-approval-legal-notes"/);
  assert.match(view, /label: 'Presentation report'[\s\S]{0,140}href: paths\.admin\.presentationResult\(/);
  assert.match(view, /label: 'Credit approval report'[\s\S]{0,140}href: paths\.admin\.creditApprovalResult\(/);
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
