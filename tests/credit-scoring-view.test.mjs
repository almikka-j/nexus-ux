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
  assert.match(hardStop, /HARD STOP/);
  assert.match(overlay, /OVERLAY_DEFINITIONS\.map/);
  assert.match(overlay, /Mitigants \/ evidence/);
});

test('objective score uses seven one-active collapsible factors and responsive rows', () => {
  const objective = read(`${base}objective-score-card.tsx`);
  const row = read(`${base}credit-scoring-field-row.tsx`);
  assert.match(objective, /CREDIT_SCORING_FACTORS\.map/);
  assert.match(objective, /setActiveFactor/);
  assert.match(objective, /position:\s*\{ xs: 'static', md: 'sticky' \}/);
  assert.match(row, /gridTemplateColumns:\s*\{ xs: '1fr', md:/);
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
  const titleIndex = view.indexOf('Draft actions');
  const actions = view.slice(view.lastIndexOf('{!readOnly', titleIndex), view.indexOf('</Box>}', titleIndex));
  assert.match(actions, /adminTypographySx\.cardTitle, fontWeight: 800/);
  assert.match(actions, /adminTypographySx\.denseSubtitle/);
  assert.match(actions, /direction="row" spacing=\{1\.5\} flexWrap="wrap" rowGap=\{1\.5\}/);
  assert.match(actions, /bgcolor: '#12B76A'/);
  assert.match(actions, /'&:hover': \{ bgcolor: '#0C8A4F' \}/);
  assert.ok(actions.indexOf('onClick={handleSubmit}') < actions.indexOf('onClick={handleReload}'));
  assert.ok(actions.indexOf('onClick={handleReload}') < actions.indexOf('onClick={() => setSavedOpen(true)}'));
});

test('scorecard uses a CI-style side section navigator and unnumbered card headers', () => {
  const view = read(`${base}credit-scoring-view.tsx`);
  const nav = read(`${base}credit-scoring-section-nav.tsx`);
  assert.match(view, /CreditScoringSectionNav/);
  assert.match(view, /position: \{ md: 'sticky' \}/);
  assert.match(view, /width: \{ xs: 1, md: 220 \}/);
  assert.match(nav, /IntersectionObserver/);
  assert.match(nav, /scrollIntoView\(\{ behavior: 'smooth', block: 'start' \}\)/);
  assert.match(nav, /Application Profile/);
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
