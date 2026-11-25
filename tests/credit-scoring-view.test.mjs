import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const base = 'src/sections/admin/credit-scoring/';

test('editable scorecard is composed from five sections', () => {
  const files = [
    'application-profile-card.tsx',
    'hard-stop-screening-card.tsx',
    'objective-score-card.tsx',
    'risk-overlay-card.tsx',
    'final-classification-card.tsx',
    'credit-scoring-view.tsx',
  ];
  files.forEach((file) => assert.equal(existsSync(new URL(`../${base}${file}`, import.meta.url)), true));
  const view = read(`${base}credit-scoring-view.tsx`);
  assert.match(view, /ApplicationProfileCard/);
  assert.match(view, /HardStopScreeningCard/);
  assert.match(view, /ObjectiveScoreCard/);
  assert.match(view, /RiskOverlayCard/);
  assert.match(view, /FinalClassificationCard/);
  assert.match(view, /ApplicationDetailsCard[^]*collapsible/);
});

test('screening and overlay cards render their complete definition tables', () => {
  const hardStop = read(`${base}hard-stop-screening-card.tsx`);
  const overlay = read(`${base}risk-overlay-card.tsx`);
  assert.match(hardStop, /RED_FLAG_DEFINITIONS\.map/);
  assert.match(hardStop, /No/);
  assert.match(hardStop, /Pending/);
  assert.match(hardStop, /Hard Stop/);
  assert.match(overlay, /OVERLAY_DEFINITIONS\.map/);
  assert.match(overlay, /Mitigants \/ evidence/);
});

test('objective score is one table: factor rows that expand to their criteria, a total row, then the summary', () => {
  const objective = read(`${base}objective-score-card.tsx`);
  const row = read(`${base}credit-scoring-field-row.tsx`);
  assert.match(objective, /CREDIT_SCORING_FACTORS\.map/);
  assert.match(objective, /setActiveFactor\(expanded \? null : factor\.id\)/);
  assert.match(objective, /'Factor \/ criterion', 'Weight \/ max', 'Account input \/ actual', 'Evidence \/ basis', 'Score', 'Status \/ flag'/);
  assert.match(objective, /Total credit score/);
  assert.ok(objective.indexOf('Total credit score</Typography>') < objective.indexOf('<SummaryMetric label="Total credit score"'));
  assert.match(row, /export const SCORE_TABLE_COLUMNS = \{\s*xs: '1fr',\s*md:/);
  assert.match(row, /evidenceBasis/);
  assert.match(row, /Not applicable/);
});

test('final classification exposes overrides, suggested reset, and attestation', () => {
  const finalCard = read(`${base}final-classification-card.tsx`);
  assert.match(finalCard, /Override/);
  assert.match(finalCard, /Use suggested value/);
  assert.match(finalCard, /Credit Recommendation/);
  assert.match(finalCard, /Final Credit Classification/);
  assert.match(finalCard, /Residual Risk Rating/);
  assert.match(finalCard, /attested/);
});

test('page renders CreditScoringView and pending state is read-only', () => {
  const page = read('src/app/admin/applications/[id]/credit-scoring/page.tsx');
  const view = read(`${base}credit-scoring-view.tsx`);
  assert.match(page, /<CreditScoringView/);
  assert.match(view, /approvalStatus === 'pending-approval'/);
  assert.match(view, /Set for Approval/);
  assert.match(view, /Submitted for approval/);
  assert.match(view, /ApplicationReviewHeader[^>]*hideApplicationCard/);
});

test('draft action card follows the shared workflow action hierarchy', () => {
  const view = read(`${base}credit-scoring-view.tsx`);
  const card = view.slice(view.indexOf('<AdminDecisionCard'), view.indexOf('/>', view.indexOf('more={[')));
  // Set for Approval is the green primary; Reload then Save All follow as outlined actions.
  // Disabled until the Application Profile is complete.
  assert.match(card, /primary=\{\{ label: 'Set for Approval', onClick: handleSubmit, disabled: profileStatus\.missing\.length > 0 \}\}/);
  assert.ok(card.indexOf('handleReload') < card.indexOf("showToast('Credit scoring draft saved')"));
});

test('scorecard uses a CI-style side section navigator and unnumbered card headers', () => {
  const view = read(`${base}credit-scoring-view.tsx`);
  const nav = read(`${base}credit-scoring-section-nav.tsx`);
  assert.match(view, /CreditScoringSectionNav/);
  assert.match(view, /position: \{ md: 'sticky' \}/);
  assert.match(view, /width: \{ xs: 1, md: 220 \}/);
  assert.match(nav, /IntersectionObserver/);
  assert.match(nav, /scrollIntoView\(\{ behavior: 'smooth', block: 'start' \}\)/);
  assert.match(nav, /Scoring Inputs/);
  assert.match(nav, /Final Classification/);

  for (const file of [
    'application-profile-card.tsx',
    'hard-stop-screening-card.tsx',
    'objective-score-card.tsx',
    'risk-overlay-card.tsx',
    'final-classification-card.tsx',
  ]) {
    const source = read(`${base}${file}`);
    assert.doesNotMatch(source, />[1-5]<\/Box>/);
  }
});

test('preview card matches the shared preview layout and draft actions use the decision card', () => {
  const view = read(`${base}credit-scoring-view.tsx`);
  assert.match(view, /<AdminPreviewCard/);
  assert.match(view, /text="View the full formatted report generated from everything above\."/);
  assert.match(view, /buttonLabel="Preview Credit Scoring"/);
  assert.match(view, /<AdminDecisionCard\s+title="Draft actions"/);
  assert.match(view, /id="credit-scoring-preview"/);
});

test('status pills stay pill-sized with short title-case labels', () => {
  const hardStop = read(`${base}hard-stop-screening-card.tsx`);
  assert.match(hardStop, /'Hold \/ Verify'/);
  assert.doesNotMatch(hardStop, /HOLD \/ VERIFY|'HARD STOP'|'CLEAR'/);
  // The badge sits in the shared heading's non-shrinking action slot.
  assert.match(hardStop, /action=\{<StatusBadge/);
  // The heading is the shared AdminCardHeading (G44, 2026-11-26), whose action slot doesn't shrink.
  assert.match(read(`${base}credit-scoring-card-heading.tsx`), /<AdminCardHeading title=\{title\} subtitle=\{subtitle\} action=\{action\} \/>/);
  assert.match(readFileSync(new URL('../src/components/admin-ui/admin-card-heading.tsx', import.meta.url), 'utf8'), /<Box sx=\{\{ flexShrink: 0 \}\}>\{action\}<\/Box>/);
  const finalCard = read(`${base}final-classification-card.tsx`);
  assert.match(finalCard, /label=\{computed\.creditRecommendation\}/);
  assert.match(finalCard, /Approval lane: <b>\{computed\.approvalLane\}<\/b>/);
  assert.match(finalCard, /action=\{<StatusBadge/);
  assert.doesNotMatch(read(`${base}credit-scoring-report.tsx`), /HOLD \/ VERIFY|'HARD STOP'/);
});

test('scorecard forms use the shared label-above fields and form tables', () => {
  const profile = read(`${base}application-profile-card.tsx`);
  assert.match(profile, /<AdminLabeledField[\s\S]*helper=\{hints\[key\]\}/);
  assert.match(profile, /badge=\{changed \? <StatusBadge tone="warning" label="Changed" \/> : undefined\}/);
  for (const file of ['hard-stop-screening-card.tsx', 'risk-overlay-card.tsx']) {
    const source = read(`${base}${file}`);
    assert.match(source, /<AdminFormTable\s+numbered/);
    assert.match(source, /<AdminChoiceTabs/);
  }
  const finalCard = read(`${base}final-classification-card.tsx`);
  assert.match(finalCard, /OVERRIDE: justify it in the Credit Evaluation Memorandum/);
  assert.match(finalCard, /Credit officer attestation\./);
});
