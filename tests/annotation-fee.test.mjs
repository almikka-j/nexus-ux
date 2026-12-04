import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

// The pure helpers, transpiled (types only import from admin-context).
const source = ts.transpileModule(read('src/sections/admin/legal/annotation-fee.ts'), { compilerOptions: { module: ts.ModuleKind.ES2020, target: ts.ScriptTarget.ES2020 } }).outputText;
const fee = await import(`data:text/javascript,${encodeURIComponent(source)}`);

test('fixed fees from the loan amount — DST and Notarial match the staging screen; Total adds the typed fees', () => {
  const fixed = fee.computedFees(6364949.13);
  assert.equal(fixed.dst, 25479.8);
  assert.equal(fixed.notarial, 6364.95);
  assert.ok(Math.abs(fixed.entryFee - 29788.27) < 1, String(fixed.entryFee));
  const draft = { ...fee.createAnnotationFee(), loanAmount: '500000', inputs: { ...fee.createAnnotationFee().inputs, taxMapping: '300', others: '1,000' } };
  const f = fee.computedFees(500000);
  assert.equal(fee.annotationTotal(draft), Math.round((f.entryFee + f.dst + f.notarial + 1300) * 100) / 100);
  assert.deepEqual(fee.computedFees(0), { entryFee: 0, dst: 0, notarial: 0 });
  assert.equal(fee.canEncodeAnnotation({ ...draft, status: 'declined' }), true);
  assert.equal(fee.canEncodeAnnotation({ ...draft, status: 'pending-approval' }), false);
  assert.equal(fee.hydrateAnnotationFee({ inputs: { taxMapping: '5' } }).inputs.others, '');
});

test('several annotations: hydrate (an older single fee carries over), annotated collateral, mortgage type by collateral type', () => {
  assert.deepEqual(fee.hydrateAnnotationFees(undefined, undefined), []);
  assert.equal(fee.hydrateAnnotationFees(undefined, { status: 'approved', loanAmount: '1' }).length, 1);
  assert.equal(fee.hydrateAnnotationFees(undefined, { status: 'not-submitted' }).length, 0);
  const list = fee.hydrateAnnotationFees([{ id: 'a', collateralIds: ['c1', 'c2'] }, { id: 'b', collateralIds: ['c3'] }], undefined);
  assert.deepEqual([...fee.annotatedCollateralIds(list)].sort(), ['c1', 'c2', 'c3']);
  assert.equal(fee.mortgageTypeFor('Real Estate'), 'REM');
  assert.equal(fee.mortgageTypeFor('Chattel'), 'CM');
  assert.equal(fee.mortgageTypeFor('Machineries'), 'CM');
});

test('Legal page: Encode Annotation — one multi-select field picks the titles (first pick locks the type; annotated disabled) and the fee follows it (Financial Statement layout)', () => {
  const sections = read('src/sections/admin/legal/legal-sections.tsx');
  assert.match(sections, /\{ id: 'legal-documents', label: 'Legal Documents' \},[\s\S]{0,80}\{ id: 'legal-annotation-fee', label: 'Annotation Fee' \}/);
  const card = read('src/sections/admin/legal/legal-annotation-fee.tsx');
  assert.doesNotMatch(card, /SelectCollateralDialog|AdminChoiceTabs|CollateralPicker/);
  assert.match(card, /disabled=\{!!cannotAdd\}\s*onClick=\{\(\) => setOpen\(\{ mode: 'create' \}\)\}/);
  // One field (2026-12-03): the multi-select, with disabled options and the reason under them.
  assert.match(card, /<MultiSelectField\s+label="Collateral"[\s\S]{0,160}options=\{options\}[\s\S]{0,60}disabled=\{!creating\}/);
  assert.match(card, /`Already annotated — \$\{annotationStatusCopy\(other\)\.label\}`/);
  assert.match(card, /`\$\{item\.type\} — one collateral type per annotation`/);
  // Select the property first; then its details (shown, nothing typed — no Property Owner field) and the fee.
  assert.match(card, /\{titles\.length > 0 && \(/);
  // No separate details card (2026-12-03); "collateral", not "property" (chattels too).
  assert.doesNotMatch(card, /Property Details|AdminFactChip|label="Property Owner"/);
  assert.match(card, /<SectionCard title="Collateral"/);
  // Under the field, the selected collateral as a compact table (user's pick, 2026-12-03).
  assert.match(card, /Selected Collateral · \{titles\.length\}/);
  for (const head of ['>Title / Ref. No.<', '>Owner<', '>Location<']) assert.ok(card.includes(head), head);
  // Loan Amount and Type of Mortgage are the fee grid's Basis rows (not in the Total).
  assert.match(card, /<AdminDataGridSectionRow label="Basis" colSpan=\{2\} \/>\s*\{computed\('Loan Amount', loan\)\}/);
  assert.match(card, /'Select the collateral first'/);
  // The button is Request Annotation Fee (not Encode).
  assert.match(card, /Request Annotation Fee\s*<\/Button>/);
  // No subtitle on the card (2026-12-04) — the Legal Decision's notice says what is not yet annotated; no "Annotations · n" label.
  assert.doesNotMatch(card, /not yet annotated/);
  assert.doesNotMatch(card, /Annotations · \{fees\.length\}/);
  assert.doesNotMatch(card, />\s*Encode Annotation\s*</);
  assert.match(card, /onSubmit\(\{ \.\.\.values, collateralIds: selected \}\)/);
  assert.match(card, /if \(open\.mode === 'create'\) onCreate\(\{ \.\.\.data, collateralIds \}\);/);
  // Financial Statement layout.
  assert.match(card, /PaperProps=\{\{ sx: \{ borderRadius: '16px', bgcolor: '#F8F9FC' \} \}\}/);
  assert.match(card, /<DialogTitle sx=\{\{ position: 'sticky'/);
  assert.match(card, /<AdminDataGridInputRow/);
  // Compact fee grid (2026-12-03) — the design system's AdminDataGrid compact.
  assert.match(card, /<AdminDataGrid columns=\{AMOUNT_COLUMN\} compact>/);
  assert.match(read('src/components/admin-ui/admin-data-grid.tsx'), /'& \.MuiInputBase-root': \{ height: 26, fontSize: 12\.5 \}/);
  assert.match(card, /computed\('Total', annotationTotal\(values\), 'total'\)/);
  // The shared multi-select gained disabled options with a hint (backwards compatible).
  const fields = read('src/sections/admin/credit-approval/credit-approval-fields.tsx');
  assert.match(fields, /disabled=\{option\.disabled\}/);
  assert.match(fields, /secondary=\{option\.hint \?\? option\.secondary\}/);
  assert.match(read('src/sections/admin/legal/legal-view.tsx'), /<LegalAnnotationFeeCard\s+fees=\{review\.legal\.annotationFees\}/);
});

test('Legal sample: several titles of two types on the Offered Collateral (removed with the sample); one annotation over two titles', () => {
  const sample = read('src/sections/admin/legal/sample-legal.ts');
  assert.equal((sample.match(/refNo: 'TCT 057-/g) ?? []).length, 6);
  assert.equal((sample.match(/type: 'Chattel'/g) ?? []).length, 2);
  assert.match(sample, /\.filter\(\(item\) => item\.type === firstType\)\.slice\(0, 2\)/);
  const context = read('src/auth/admin-context.tsx');
  assert.match(context, /\.\.\.SAMPLE_LEGAL_COLLATERALS\.filter\(\(item\) => !have\.has\(item\.id\)\)/);
  assert.match(context, /!item\.id\.startsWith\(SAMPLE_LEGAL_COLLATERAL_PREFIX\)/);
});

test('the same fee flow per annotation: Fee Approvals (approve / decline, Payment Verification) → Payment Verification (verify)', () => {
  const approvals = read('src/sections/admin/fee-approvals-view.tsx');
  assert.match(approvals, /approveAnnotationFee\(reviewing\.feeId, reviewing\.revision\)/);
  assert.match(approvals, /declineAnnotationFee\(reviewing\.feeId, reason, reviewing\.revision\)/);
  assert.match(approvals, /setAnnotationFeePayment\(paying\.feeId, data\)/);
  assert.match(approvals, /<MenuItem value="annotation-fee">Annotation Fee<\/MenuItem>/);
  assert.match(read('src/sections/admin/payment-view.tsx'), /markAnnotationFeeAsPaid\(verifying\.feeId\)/);
  const context = read('src/auth/admin-context.tsx');
  // A new annotation: selected collateral of one type, none already annotated.
  assert.match(context, /if \(collaterals\.some\(\(item\) => taken\.has\(item\.id\) \|\| item\.type !== collaterals\[0\]\.type\)\) return prev;/);
  assert.match(context, /fee\.status === 'approved' \|\| !data\.propertyDescription\.trim\(\)/);
  assert.match(context, /fee\.status === 'approved' && fee\.payment\.submittedAt \?/);
});

test('the Legal page always has several titles: fewer than three on the Offered Collateral → the sample titles are added', () => {
  const view = read('src/sections/admin/legal/legal-view.tsx');
  assert.match(view, /if \(!signUpData \|\| collateralCount >= 3\) return;/);
  assert.match(view, /\.\.\.SAMPLE_LEGAL_COLLATERALS\.filter\(\(item\) => !have\.has\(item\.id\)\)/);
});

test('Annotation fee is editable until approved: Edit while For Approval (Save Changes), Re-encode once Declined', () => {
  const card = readFileSync(new URL('../src/sections/admin/legal/legal-annotation-fee.tsx', import.meta.url), 'utf8');
  assert.match(card, /fee\.status === 'declined' \? \([\s\S]{0,400}Re-encode[\s\S]{0,400}fee\.status !== 'approved' && \([\s\S]{0,400}Edit/);
  assert.match(card, /mode === 'resubmit' && fee\?\.status === 'pending-approval' \? 'Save Changes' : 'Submit for Approval'/);
  const context = readFileSync(new URL('../src/auth/admin-context.tsx', import.meta.url), 'utf8');
  assert.match(context, /fee\.status === 'approved' \|\| !data\.propertyDescription\.trim\(\)/);
});

test('Edit vs approve conflict: each save bumps the revision; Fee Approvals acts only on the revision it showed', () => {
  const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
  const fee = read('src/sections/admin/legal/annotation-fee.ts');
  assert.match(fee, /revision: 1,\s*lastEdit: null,/);
  assert.match(fee, /export function annotationChanges\(/);
  const context = read('src/auth/admin-context.tsx');
  // An edit while For Approval: stays For Approval, revision + 1, what changed recorded; no change → no save.
  assert.match(context, /if \(!changes\.length\) return fee;\s*return \{ \.\.\.fee, \.\.\.data, revision: fee\.revision \+ 1, lastEdit: \{ at: now, changes \} \};/);
  // Approve / Decline refuse a revision the approver did not see.
  assert.match(context, /fee\.status === 'pending-approval' && \(revision === undefined \|\| revision === fee\.revision\) \? \{ \.\.\.fee, status: 'approved'/);
  assert.match(context, /reason\.trim\(\) && \(revision === undefined \|\| revision === fee\.revision\) \? \{ \.\.\.fee, status: 'declined'/);
  // Another tab's save syncs in, so no tab acts on a stale copy.
  assert.match(context, /window\.addEventListener\('storage', onStorage\)/);
  const approvals = read('src/sections/admin/fee-approvals-view.tsx');
  assert.match(approvals, /if \(!reviewing \|\| staleAnnotation\(reviewing\)\) return;/);
  assert.match(approvals, /This request was edited while you were reviewing it/);
  assert.match(approvals, /Edited \{formatAdminDate\(row\.edited\.at, \{ time: true \}\)\}/);
  assert.match(read('src/sections/admin/review-fee-dialog.tsx'), /\{notice\}/);
});

test('annotationPending: Docs in Order waits for every title annotated and every fee Paid (2026-12-04)', () => {
  const ids = ['c1', 'c2', 'c3'];
  assert.equal(fee.annotationPending([], []), '');
  assert.equal(fee.annotationPending([], ids), '3 of 3 titles not yet annotated');
  const paid = { ...fee.createAnnotationFee('a'), collateralIds: ['c1', 'c2'], status: 'approved', payment: { ...fee.createAnnotationFee().payment, paidAt: '2026-12-04T00:00:00Z' } };
  assert.equal(fee.annotationPending([paid], ids), '1 of 3 titles not yet annotated');
  const pending = { ...fee.createAnnotationFee('b'), collateralIds: ['c3'], status: 'pending-approval' };
  assert.equal(fee.annotationPending([paid, pending], ids), '1 annotation fee not yet paid');
  assert.equal(fee.annotationPending([paid, { ...pending, status: 'approved', payment: paid.payment }], ids), '');
  // Fill with Sample Data lives only in the floating settings — never in the modal (2026-12-04).
  const card = read('src/sections/admin/legal/legal-annotation-fee.tsx');
  assert.doesNotMatch(card, /<Button[^>]*>\s*Fill/);
  assert.match(card, /useRegisterPageActions\([\s\S]{0,400}label: 'Fill Annotation Fee with Sample Data'/);
  assert.match(read('src/layouts/admin/nav-settings-button.tsx'), /zIndex: \(theme\) => theme\.zIndex\.modal \+ 1/);
});
