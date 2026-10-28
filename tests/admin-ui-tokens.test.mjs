import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

function loadAdminTokens() {
  const source = readFileSync(
    new URL('../src/components/admin-ui/admin-tokens.ts', import.meta.url),
    'utf8'
  );
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  });
  const exports = {};
  runInNewContext(outputText, { exports, require: () => ({}) });
  return exports;
}

test('shared admin layout tokens expose the compact Credit Scoring rhythm', () => {
  const tokens = loadAdminTokens();
  assert.equal(tokens.adminPageSx.py.xs, 3);
  assert.equal(tokens.adminPageSx.py.md, 5);
  assert.equal(tokens.adminCardSx.p.xs, 2);
  assert.equal(tokens.adminCardSx.p.md, 2.5);
  assert.equal(tokens.ADMIN_CARD_STACK_SPACING, 2);
  assert.equal(tokens.ADMIN_CARD_HEADING_GAP, 0);
});

test('shared admin typography tokens define each reusable information role', () => {
  const { adminTypographySx } = loadAdminTokens();
  assert.equal(adminTypographySx.pageTitle.fontSize, 30);
  assert.equal(adminTypographySx.pageSubtitle.fontSize, 14);
  assert.equal(adminTypographySx.cardTitle.fontSize, 16);
  // Weight 800 since every page migrated to the Credit Scoring hierarchy.
  assert.equal(adminTypographySx.cardTitle.fontWeight, 800);
  assert.equal(adminTypographySx.cardSubtitle.fontSize, 13.5);
  assert.equal(adminTypographySx.denseSubtitle.fontSize, 12);
  assert.equal(adminTypographySx.body.fontSize, 13.5);
  assert.equal(adminTypographySx.fieldLabel.fontSize, 12.5);
  assert.equal(adminTypographySx.subSectionLabel.fontSize, 12);
  assert.equal(adminTypographySx.tableHeader.fontSize, 11);
  assert.equal(adminTypographySx.meta.fontSize, 11.5);
});
