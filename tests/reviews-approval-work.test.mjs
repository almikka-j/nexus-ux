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

test('Collateral Amendments (2026-12-10): shown once the memo is approved; Add Collateral → To Endorse; edit / remove while pending', () => {
  const card = read(`${dir}/reviews-approval-collateral.tsx`);
  assert.match(card, /saveLabel="Add Collateral"/);
  for (const label of ['label="Type"', 'label="TCT / Ref. No."', 'label="Market Value"', 'label="Province"', 'label="City / Municipality"', 'label="Barangay"', 'label="Zip Code"'])
    assert.ok(card.includes(label), label);
  assert.doesNotMatch(card, /onDecide/);
  // Edit opens in a row right under its line (full width), with Cancel / Save Changes — only while editable.
  assert.match(card, /editable && item\.status === 'pending' && \(\s*<Stack[\s\S]{0,300}aria-label=\{`Edit \$\{item\.refNo\}`\}[\s\S]{0,200}onClick=\{\(\) => setEditing\(\{ id: item\.id, entry: fromItem\(item\) \}\)\}/);
  assert.match(card, /open && editing && \(\s*<AdminTableEditRow\s+key=\{`\$\{item\.id\}-edit`\}\s+colSpan=\{COLUMNS\}/);
  assert.match(card, /editable && !busy \? \(\s*<Button/);
  assert.match(card, /sx=\{adminRowIconButtonSx\}/);
  assert.match(card, /onUpdate\(item\.id, toSaved\(editing\.entry\)\)/);
  assert.match(card, /hasLocation\(entry\.type\) && \(/);
  assert.match(read('src/auth/admin-context.tsx'), /updateCollateralAmendment: \(id, entry\) =>[\s\S]{0,300}item\.id === id && item\.status === 'pending'/);
  const state = read(`${dir}/reviews-approval-state.ts`);
  assert.match(state, /pending: \{ label: 'To Endorse', tone: 'warning' \}/);
  assert.match(read('src/auth/admin-context.tsx'), /reviewsApproval: hydrateReviewsApproval\(storedReview\.reviewsApproval\)/);
  const view = read(`${dir}/reviews-approval-view.tsx`);
  assert.match(view, /const collateralEditable = stage === 'memo-approved';/);
  assert.match(view, /const showCollateral = collateralEditable \|\| endorsedBefore\.length > 0;/);
});

test("The flow (2026-12-10): the Decision is the Client's Decision (Accepted → Legal / Deferred → the memo / Declined → Negative List); the memo's outcome: Endorse to Appraisal loops, or Retain Credit Approval / Approved Account Not Availed", () => {
  const card = read(`${dir}/reviews-approval-decision.tsx`);
  assert.match(card, /export function ClientDecisionCard\(/);
  assert.match(card, /title="Client's Decision"/);
  assert.match(card, /label: 'Accepted — Proceed to Legal', onClick: onAccept, disabled: !open \|\| !signed/);
  assert.match(card, /label: 'Declined', tone: 'destructive', onClick: \(\) => setDeclining\(true\)/);
  // Deferred has no modal: the memo opens at once (its Request holds the amendment).
  assert.match(card, /label: 'Deferred', tone: 'neutral'[\s\S]{0,80}onClick: \(\) => onRespond\('deferred', ''\)/);
  assert.match(read('src/auth/admin-context.tsx'), /const needsReason = response === 'declined';/);
  assert.match(card, /The client is added to the Negative List and the application ends\./);
  assert.match(card, /export function MemorandumDecisionCard\(/);
  assert.match(card, /label: 'Endorse to Appraisal'[\s\S]{0,140}disabled: !toEndorse/);
  assert.match(card, /primary=\{\{ label: 'Retain Credit Approval'/);
  assert.match(card, /secondary=\{\{ label: 'Approved Account Not Availed', tone: 'destructive', onClick: \(\) => setAsking\(true\) \}\}/);
  assert.doesNotMatch(card, /Amendment Rejected|Revise Credit Approval|Acceptable/);
  const state = read(`${dir}/reviews-approval-state.ts`);
  assert.match(state, /export const canProceedToLegal = \(draft: ReviewsApprovalDraft\) => letterSigned\(draft\) && draft\.clientResponse === 'accepted';/);
  assert.match(state, /return approved \* 2 > voters\.length \? 'approved' : 'disapproved';/);
  assert.match(state, /export const memorandumOpen = \(draft: ReviewsApprovalDraft\) => draft\.clientResponse === 'deferred';/);
  assert.match(state, /if \(status === 'disapproved'\) return 'retain';/);
  assert.doesNotMatch(state, /amendmentReview/);
  const context = read('src/auth/admin-context.tsx');
  assert.match(context, /response === 'declined' \? \{ \.\.\.next, decision: 'declined', remarks: reason/);
  assert.match(context, /attendees: memoAttendeesFrom\(prev\.review\.presentation\)/);
  assert.match(context, /appraisal: \{ \.\.\.prev\.review\.appraisal, passed: null \}/);
  assert.match(context, /createAppraisalGroup\(item\.refNo\.trim\(\), groupType\(item\.type\)\)/);
  assert.match(context, /presentation: createInitialPresentation\(\),\s*reviewsApproval: restartForRevision\(endorsed, `Memorandum approved: \$\{subject\}`, now, by\)/);
  assert.match(context, /reviewsApproval: retainCreditApproval\(current, new Date\(\)\.toISOString\(\), by\)/);
  assert.match(context, /if \(!reason \|\| reviewsApprovalStage\(current\) !== 'retain'\) return prev;/);
  assert.match(read('src/auth/step-completion.ts'), /reviewsApproval: \(review\) => review\.reviewsApproval\?\.decision === 'proceed-legal'/);
  const view = read(`${dir}/reviews-approval-view.tsx`);
  assert.match(view, /respondReviewsApprovalClient\('accepted', '', officer\);\s*decideReviewsApproval\('proceed-legal', '', officer\);\s*router\.push\(paths\.admin\.legal\(id\)\);/);
  assert.match(view, /if \(response === 'declined'\) addToNegativeList\(/);
  assert.match(view, /endorseCollateralToAppraisal\(officer\);\s*router\.push\(paths\.admin\.appraisal\(id\)\);/);
  // Always ongoing for the simulation: a round sent back does not lock the page (2026-12-10).
  assert.doesNotMatch(view, /revisionPending/);
  assert.match(card, /const open = canRespond\(draft\);/);
  assert.doesNotMatch(view, /Revise Credit Approval/);
});

test('Memorandum Approval (2026-12-10): the form on Reviews and Approval; its own page in Report Approvals where the Presentation\'s voters vote', () => {
  const memo = read(`${dir}/reviews-approval-memorandum.tsx`);
  for (const label of ["'Memo To'", "'Memo From'", "'Date'", "'Subject'", "'Prepared by'", "'Endorsed by'", "'Background'", "'Request'", "'Recommendation / Justification'"])
    assert.ok(memo.includes(label), label);
  assert.match(memo, /disabled=\{!memoReady\(memo\)\}/);
  assert.match(memo, /<PresentationVotes draft=\{memo\} committees=\{committees\} \/>/);
  // No Download (2026-12-10).
  assert.doesNotMatch(memo, /Download|downloadMemorandumPdf/);
  assert.match(read('src/routes/paths.ts'), /'presentation' \| 'memorandum'/);
  assert.match(read('src/app/admin/report-approvals/[kind]/page.tsx'), /if \(params\.kind === 'memorandum'\) return <MemorandumApprovalDetailView \/>;/);
  const list = read('src/sections/admin/report-approvals-view.tsx');
  assert.match(list, /router\.push\(paths\.admin\.reportApprovalsDetail\('memorandum'\)\)/);
  assert.match(list, /<AdminTypePill label="Memorandum Approval" tone="info" \/>/);
  const approver = read(`${dir}/memorandum-approval-detail-view.tsx`);
  assert.match(approver, /title="Your Vote"/);
  // The reports the approver weighs the memo against, on the memo's card.
  for (const label of ["'Approval Letter'", "'Credit approval report'", "'Presentation report'", "'Appraisal report'", "'Financial evaluation report'"]) assert.ok(approver.includes(label), label);
  assert.match(approver, /voteReviewsApprovalMemorandum\(me\.committee, me\.attendee\.id, vote, remarks\)/);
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

test('Reviews and Approval: Approval Letter, Client\'s Decision (the Decision), Memorandum Approval, Collateral Amendments, the memo\'s Decision; no Inform Borrower card; reports as buttons', () => {
  const view = read(`${dir}/reviews-approval-view.tsx`);
  const at = (text) => view.indexOf(text);
  const order = ['<ApprovalLetterCard', '<ClientDecisionCard', '<MemorandumCard', '<CollateralAmendmentsCard', '<MemorandumDecisionCard'].map(at);
  assert.ok(order.every((value, index) => value > 0 && (index === 0 || value > order[index - 1])), String(order));
  assert.doesNotMatch(view, /InformBorrower|informBorrower/);
  // The Presentation and the Credit Approval open as report buttons, not cards (2026-12-03).
  assert.doesNotMatch(view, /<PresentationVotes|id="reviews-approval-votes"|id="reviews-approval-legal-notes"/);
  assert.match(view, /label: 'Presentation report'[\s\S]{0,140}href: paths\.admin\.presentationResult\(/);
  assert.match(view, /label: 'Credit approval report'[\s\S]{0,140}href: paths\.admin\.creditApprovalResult\(/);
  // The sample's additional collateral (To Endorse).
  const sample = read(`${dir}/sample-reviews-approval.ts`);
  // Five additional collateral, all To Endorse (three Real Estate with location parts); the memo filled.
  assert.equal((sample.match(/refNo: '/g) ?? []).length, 5);
  assert.match(sample, /status: 'pending',/);
  assert.match(sample, /locationParts: parts/);
  // Fill with Sample Data fills the open form where the step stands — never starts over (2026-12-10).
  assert.match(sample, /return \{ \.\.\.draft, memorandum: voted, collateralAmendments, sampleData: true \};/);
  // During the vote it fills a Disapproved vote; Fill with Sample Votes gives Approved.
  assert.match(sample, /buildSampleMemoVotes\(memorandum, 'disapproved'\)/);
  assert.match(read('src/auth/admin-context.tsx'), /fillMemorandumApprovalSample: \(officer\) =>/);
  assert.match(sample, /const memoDraft = memorandumOpen\(draft\) && !draft\.memorandum\.submittedAt && stage === 'memorandum';/);
  assert.match(sample, /stage === 'memo-approved' \? \[\.\.\.draft\.collateralAmendments, \.\.\.sampleAmendments\(officer\)/);
  const result = read('src/sections/admin/presentation/presentation-result-view.tsx');
  for (const title of ['Decision', 'Votes', 'Minutes & Directives', 'Legal Notes']) assert.ok(result.includes(`title="${title}"`), title);
  assert.match(read('src/routes/paths.ts'), /presentationResult: \(id: string\) => `\/admin\/applications\/\$\{id\}\/presentation\/result`/);
});
