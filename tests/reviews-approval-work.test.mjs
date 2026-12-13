import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const dir = 'src/sections/admin/reviews-approval';

test('the Approval Letter: PGFC\'s letter auto-populated; View and Download (no Generate, no DOCX); no signing (2026-12-10); the Legal page untouched', () => {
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
  // No signing (2026-12-10).
  assert.doesNotMatch(card, /For Document Signing|Upload Signed|View Signed/);
  const context = read('src/auth/admin-context.tsx');
  assert.doesNotMatch(context, /sendApprovalLetterForSigning|uploadSignedApprovalLetter/);
  assert.doesNotMatch(context, /generateApprovalLetter/);
  const view = read(`${dir}/reviews-approval-view.tsx`);
  assert.match(view, /<ApprovalLetterCard/);
  assert.doesNotMatch(view, /LegalDocumentsTable/);
  // The Legal page keeps its own table, Generate and preview.
  assert.match(read('src/sections/admin/legal/legal-sections.tsx'), /Generate/);
  assert.match(read('src/sections/admin/legal/legal-view.tsx'), /const context = useLegalContext\(\);/);
});

test('Collateral Amendments card (component kept, no longer on the page since 2026-12-10): Add Collateral → To Endorse; edit / remove while pending', () => {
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
  // Not on Reviews and Approval any more — the approved memo goes to the Requirement Checklist or the Credit Approval.
  assert.doesNotMatch(read(`${dir}/reviews-approval-view.tsx`), /CollateralAmendmentsCard|endorseCollateralToAppraisal/);
});

test("The flow (2026-12-10): the Decision is the Client's Decision (Accepted → Legal / Deferred → the memo / Declined → Negative List); the memo's outcome: Proceed to Requirement Checklist / Credit Approval (the loop), or Retain Credit Approval / Approved – Not Availed", () => {
  const card = read(`${dir}/reviews-approval-decision.tsx`);
  assert.match(card, /export function ClientDecisionCard\(/);
  assert.match(card, /title="Client's Decision"/);
  assert.match(card, /label: 'Accepted', onClick: onAccept, disabled: !open \}/);
  assert.match(card, /label: 'Declined', tone: 'destructive', onClick: \(\) => setDeclining\(true\)/);
  // Deferred has no modal: the memo opens at once (its Request holds the amendment).
  assert.match(card, /label: 'Deferred', tone: 'neutral'[\s\S]{0,80}onClick: \(\) => onRespond\('deferred', ''\)/);
  assert.match(read('src/auth/admin-context.tsx'), /const needsReason = response === 'declined';/);
  assert.match(card, /The client is added to the Negative List and the application ends\./);
  assert.match(card, /export function MemorandumDecisionCard\(/);
  assert.match(card, /primary=\{\{ label: 'Proceed to Requirement Checklist', tone: 'primary'[\s\S]{0,120}onClick: \(\) => onProceed\('requirement-checklist'\) \}\}/);
  assert.match(card, /secondary=\{\{ label: 'Proceed to Credit Approval', tone: 'neutral', icon: 'solar:document-text-bold-duotone', onClick: \(\) => onProceed\('credit-approval'\) \}\}/);
  assert.doesNotMatch(card, /Endorse to Appraisal/);
  assert.match(card, /primary=\{\{ label: 'Retain Credit Approval'/);
  assert.match(card, /secondary=\{\{ label: 'Approved – Not Availed', tone: 'destructive', onClick: \(\) => setAsking\(true\) \}\}/);
  assert.doesNotMatch(card, /Amendment Rejected|Revise Credit Approval|Acceptable/);
  const state = read(`${dir}/reviews-approval-state.ts`);
  assert.match(state, /export const canProceedToLegal = \(draft: ReviewsApprovalDraft\) => draft\.clientResponse === 'accepted';/);
  assert.match(state, /return approved \* 2 > voters\.length \? 'approved' : 'disapproved';/);
  assert.match(state, /export const memorandumOpen = \(draft: ReviewsApprovalDraft\) => draft\.clientResponse === 'deferred';/);
  assert.match(state, /if \(status === 'disapproved'\) return 'retain';/);
  assert.doesNotMatch(state, /amendmentReview/);
  const context = read('src/auth/admin-context.tsx');
  assert.match(context, /response === 'declined' \? \{ \.\.\.next, decision: 'declined', remarks: reason/);
  assert.match(context, /attendees: memoAttendeesFrom\(prev\.review\.presentation\)/);
  assert.match(context, /proceedMemorandumTo: \(target, by\) =>[\s\S]{0,200}if \(reviewsApprovalStage\(current\) !== 'memo-approved'\) return prev;/);
  assert.match(context, /presentation: createInitialPresentation\(\),\s*reviewsApproval: restartForRevision\(current, `Memorandum approved: \$\{subject\} — back to \$\{where\}`, now, by, target\)/);
  assert.doesNotMatch(context, /endorseCollateralToAppraisal/);
  assert.match(context, /reviewsApproval: retainCreditApproval\(current, new Date\(\)\.toISOString\(\), by\)/);
  assert.match(context, /if \(!reason \|\| reviewsApprovalStage\(current\) !== 'retain'\) return prev;/);
  assert.match(read('src/auth/step-completion.ts'), /reviewsApproval: \(review\) => review\.reviewsApproval\?\.decision === 'proceed-legal'/);
  const view = read(`${dir}/reviews-approval-view.tsx`);
  assert.match(view, /respondReviewsApprovalClient\('accepted', '', officer\);\s*decideReviewsApproval\('proceed-legal', '', officer\);\s*router\.push\(paths\.admin\.legal\(id\)\);/);
  assert.match(view, /if \(response === 'declined'\) addToNegativeList\(/);
  // The memo's result is decided on the Memorandum Approval nav's page (admin mode), not on Reviews and Approval.
  const adminPage = read(`${dir}/memorandum-approval-detail-view.tsx`);
  assert.match(adminPage, /proceedMemorandumTo\(target, officer\);\s*router\.push\(target === 'credit-approval' \? paths\.admin\.creditApproval\(id\) : paths\.admin\.requirementChecklist\(id\)\);/);
  assert.match(adminPage, /\{adminMode &&[\s\S]{0,400}<MemorandumDecisionCard/);
  assert.match(adminPage, /\{!adminMode && \(\s*<YourVoteCard/);
  // The admin page's floating settings: Ongoing Vote / Approved / Declined (2026-12-10).
  for (const [label, outcome] of [['Ongoing Vote', 'ongoing'], ['Approved', 'approved'], ['Declined', 'disapproved']])
    assert.ok(adminPage.includes(`label: '${label}'`) && adminPage.includes(`simulateMemorandumOutcome('${outcome}', officer)`), label);
  assert.match(read(`${dir}/sample-reviews-approval.ts`), /export function simulateMemorandumOutcome\(/);
  // The first card's details.
  for (const chip of ["label: 'Approved Loan Amount'", "label: 'Memo To'", "label: 'Endorsed'", "label: 'Votes'"]) assert.ok(adminPage.includes(chip), chip);
  assert.doesNotMatch(view, /<MemorandumDecisionCard/);
  // Once endorsed, the memo card is gone from Reviews and Approval (2026-12-10) — the Client's Decision notice links to Memorandum Approval.
  assert.match(view, /const memoForm = showMemo;/);
  assert.match(view, /resultHref=\{paths\.admin\.memorandumApprovalDetail\(id\)\}/);
  // Endorse opens the memo's page (Memorandum Approval).
  assert.match(view, /endorseReviewsApprovalMemorandum\(officer\);\s*\/\/[^\n]*\n\s*router\.push\(paths\.admin\.memorandumApprovalDetail\(id\)\);/);
  assert.match(view, /\{!legalView && memoForm && \(\s*<MemorandumCard/);
  assert.match(view, /memoHref=\{paths\.admin\.memorandumApprovalDetail\(id\)\}/);
  // Always ongoing for the simulation: a round sent back does not lock the page (2026-12-10).
  assert.doesNotMatch(view, /revisionPending/);
  assert.match(card, /const open = canRespond\(draft\);/);
  assert.doesNotMatch(view, /Revise Credit Approval/);
});

test('Memorandum Approval (2026-12-10): the form on Reviews and Approval; its own nav item (Memorandum Approval) where the Presentation\'s voters vote', () => {
  const memo = read(`${dir}/reviews-approval-memorandum.tsx`);
  assert.doesNotMatch(memo, /'Memo From'/);
  for (const label of ["'Memo To'", "'Date'", "'Subject'", "'Prepared by'", "'Endorsed by'", "'Background'", "'Request'", "'Recommendation / Justification'"])
    assert.ok(memo.includes(label), label);
  assert.match(memo, /disabled=\{!memoReady\(memo\)\}/);
  // Votes only in Report Approvals (2026-12-10): Reviews and Approval's memo card and View Memo show no votes.
  // The card is the form only — no endorsed status row, no View Memo modal on Reviews and Approval.
  // Endorsed: the status row (View Memo, Open Memorandum Approval once there is a result) — no votes.
  assert.match(memo, /'Waiting for the result from Report Approvals'/);
  assert.match(memo, /Open Memorandum Approval/);
  assert.match(memo, /<MemorandumContent memo=\{memo\} committees=\{committees\} showVotes=\{false\} \/>/);
  // A form, not the report layout (2026-12-10): Memo To a dropdown + Subject; the rest stamped on Endorse.
  const form = memo.slice(memo.indexOf('{editing ? ('), memo.indexOf('Endorsed: the status only'));
  assert.match(form, /select[\s\S]*?label="Memo To \*"/);
  assert.match(form, /multiple: true/);
  assert.doesNotMatch(form, /AdminNumberedSectionHeader|label="(Memo From|Date|Prepared by|Endorsed by)/);
  assert.match(form, /<AdminLabeledField/);
  const memoState = read(`${dir}/reviews-approval-state.ts`);
  assert.match(memoState, /export const memoReady = \(memo: MemorandumFields\) => !!memo\.memoTo\.trim\(\) && !!memo\.subject\.trim\(\) && !!textOf\(memo\.request\);/);
  assert.match(memoState, /return \{ memoFrom: name, date, preparedBy: name, endorsedBy: name \};/);
  assert.match(read('src/auth/admin-context.tsx'), /\.\.\.memoEndorsementStamp\(by\), submittedAt/);
  // Clear Deferred at the Client's Decision card's top right.
  assert.match(read(`${dir}/reviews-approval-decision.tsx`), /headerAction=\{\s*deferred && open \?/);
  assert.match(memo, /<PresentationVotes draft=\{memo\} committees=\{committees\} \/>/);
  // No Download (2026-12-10).
  assert.doesNotMatch(memo, /Download|downloadMemorandumPdf/);
  // Its own nav item under Reviews and Approval (2026-12-10) — out of Report Approvals.
  const paths = read('src/routes/paths.ts');
  assert.match(paths, /memorandumApprovals: '\/admin\/memorandum-approvals'/);
  assert.match(paths, /'presentation' \| 'memorandum'/);
  const nav = read('src/layouts/admin/config-nav-admin.tsx');
  assert.ok(nav.indexOf("title: 'Memorandum Approval'") > nav.indexOf("title: 'Reviews and Approval'"));
  assert.ok(nav.indexOf("title: 'Memorandum Approval'") < nav.indexOf("title: 'Legal'"));
  // The memo's page keeps the nav item active.
  // Its memo pages keep the nav item active (2026-12-11: shared with Loan Availment's slip pages).
  assert.match(nav, /base === paths\.admin\.memorandumApprovals \|\| base === paths\.admin\.loanAvailment/);
  assert.match(nav, /withDetail && pathname\.startsWith\(`\$\{base\}\/`\)/);
  // Report Approvals: the vote; the nav's page: the admin's result (2026-12-10).
  assert.match(read('src/app/admin/report-approvals/[kind]/page.tsx'), /if \(params\.kind === 'memorandum'\) return <MemorandumApprovalDetailView mode="vote" \/>;/);
  assert.match(read('src/app/admin/memorandum-approvals/[id]/page.tsx'), /<MemorandumApprovalDetailView mode="admin" \/>/);
  // Listed in Report Approvals again too (2026-12-10) — opening the same approval page.
  const reportList = read('src/sections/admin/report-approvals-view.tsx');
  assert.match(reportList, /<AdminTypePill label="Memorandum Approval" tone="info" \/>/);
  assert.match(reportList, /router\.push\(paths\.admin\.reportApprovalsDetail\('memorandum'\)\)/);
  const list = read(`${dir}/memorandum-approvals-view.tsx`);
  assert.match(list, /router\.push\(paths\.admin\.memorandumApprovalDetail\(/);
  const approver = read(`${dir}/memorandum-approval-detail-view.tsx`);
  assert.match(approver, /<YourVoteCard/);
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

test('Reviews and Approval: Approval Letter, Client\'s Decision (the Decision), Memorandum Approval, the memo\'s Decision; no Inform Borrower card; reports as buttons', () => {
  const view = read(`${dir}/reviews-approval-view.tsx`);
  const at = (text) => view.indexOf(text);
  const order = ['<ApprovalLetterCard', '<ClientDecisionCard', '<MemorandumCard'].map(at);
  assert.ok(order.every((value, index) => value > 0 && (index === 0 || value > order[index - 1])), String(order));
  assert.doesNotMatch(view, /InformBorrower|informBorrower/);
  // The Presentation and the Credit Approval open as report buttons, not cards (2026-12-03).
  assert.doesNotMatch(view, /<PresentationVotes|id="reviews-approval-votes"|id="reviews-approval-legal-notes"/);
  assert.match(view, /label: 'Presentation report'[\s\S]{0,140}href: paths\.admin\.presentationResult\(/);
  assert.match(view, /label: 'Credit approval report'[\s\S]{0,140}href: paths\.admin\.creditApprovalResult\(/);
  const sample = read(`${dir}/sample-reviews-approval.ts`);
  // No sample collateral any more (2026-12-10).
  assert.doesNotMatch(sample, /SAMPLE_AMENDMENTS|sampleAmendments/);
  // Fill with Sample Data fills the open form where the step stands — never starts over (2026-12-10).
  assert.match(sample, /return \{ \.\.\.draft, memorandum: voted, sampleData: true \};/);
  // During the vote it fills a Disapproved vote; Fill with Sample Votes gives Approved.
  assert.match(sample, /buildSampleMemoVotes\(memorandum, 'disapproved'\)/);
  assert.match(read('src/auth/admin-context.tsx'), /fillMemorandumApprovalSample: \(officer\) =>/);
  assert.match(sample, /const memoDraft = memorandumOpen\(draft\) && !draft\.memorandum\.submittedAt && stage === 'memorandum';/);
  const result = read('src/sections/admin/presentation/presentation-result-view.tsx');
  for (const title of ['Result', 'Votes', 'Minutes & Directives', 'Legal Notes']) assert.ok(result.includes(`title="${title}"`), title);
  assert.match(read('src/routes/paths.ts'), /presentationResult: \(id: string\) => `\/admin\/applications\/\$\{id\}\/presentation\/result`/);
});

test('Approval Letter (2026-12-10): Legal View edits the name, address and terms; President signature and disclaimer', () => {
  const template = read('src/sections/admin/legal/legal-templates.ts');
  assert.match(template, /Sincerely yours,/);
  assert.match(template, /name: 'Rico M\. De La Cruz', position: 'President', signature: '\/assets\/signatures\/president-signature-sample\.svg'/);
  assert.match(template, /Conforme:/);
  assert.match(template, /This is an electronically generated document from the Loan Management System of PGFinance/);
  assert.ok(read('public/assets/signatures/president-signature-sample.svg').includes('<svg'));
  const fields = read('src/sections/admin/reviews-approval/approval-letter-fields.ts');
  for (const key of ["key: 'borrower'", "key: 'address'", "key: 'legal_documents'"]) assert.ok(fields.includes(key), key);
  assert.match(read('src/sections/admin/reviews-approval/approval-letter.ts'), /\.\.\.letterEdits\(review\.reviewsApproval\.approvalLetter\.fields\)/);
  // Legal View on Reviews and Approval only (2026-12-10) — not on the Memorandum Approval page.
  assert.doesNotMatch(read('src/sections/admin/reviews-approval/memorandum-approval-detail-view.tsx'), /Legal View'|legalView/);
  for (const page of ['reviews-approval-view.tsx']) {
    const view = read(`src/sections/admin/reviews-approval/${page}`);
    assert.match(view, /label: 'Switch to Legal View'/, page);
    assert.match(view, /label: 'Switch to Admin View', icon: 'solar:user-id-bold-duotone', onClick: \(\) => setLegalView\(false\)/, page);
    assert.match(view, /onSave=\{\(changes\) => setReviewsApprovalLetterFields\(changes\)\}/, page);
  }
  assert.match(read('src/auth/admin-context.tsx'), /setReviewsApprovalLetterFields: \(fields\) =>/);
  // Legal View: an Edit button on the row opens a modal (like Legal's Generate) — no fields on the card.
  const card = read('src/sections/admin/reviews-approval/reviews-approval-letter.tsx');
  assert.match(card, /\{editing && \(\s*<Button[\s\S]*?Edit\s*<\/Button>/);
  assert.match(card, /Edit Loan Approval Letter/);
  // Legal View is edit and save only: no Client's Decision (or other decisions) there, no Your Vote.
  assert.match(read('src/sections/admin/reviews-approval/reviews-approval-view.tsx'), /\{!legalView && \(\s*<ClientDecisionCard/);
});
