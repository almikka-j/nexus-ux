import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const jsx = (type, props) => ({ type, props: props ?? {} });

function load() {
  const source = readFileSync(new URL('../src/components/admin-ui/report-field.tsx', import.meta.url), 'utf8');
  const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  const exports = {};
  runInNewContext(output, {
    exports,
    require(name) {
      if (name === 'react/jsx-runtime') return { jsx, jsxs: jsx, Fragment: 'Fragment' };
      if (name.startsWith('@mui/material/')) return { default: name.split('/').at(-1) };
      assert.fail(`Unexpected import: ${name}`);
    },
  });
  return exports;
}

function findAll(node, predicate, found = []) {
  if (!node || typeof node !== 'object') return found;
  if (Array.isArray(node)) { node.forEach((child) => findAll(child, predicate, found)); return found; }
  if (predicate(node)) found.push(node);
  findAll(node.props?.children, predicate, found);
  return found;
}
const textOf = (node) => (node == null || typeof node === 'boolean' ? '' : typeof node !== 'object' ? String(node) : Array.isArray(node) ? node.map(textOf).join('') : textOf(node.props?.children));

test('FieldColumnTable: shaded header row of column titles, then one row per entry in the same columns', () => {
  const { FieldColumnTable } = load();
  const tree = FieldColumnTable({
    columns: ['Indicator', 'Result', 'Policy / Assessment'],
    rows: [['DSCR', '1.46x', 'Regular accounts'], ['LTV', '50%', 'Max 70%']],
  });
  const rows = findAll(tree, (node) => node.props?.['data-row'] !== undefined);
  assert.deepEqual(rows.map((row) => row.props['data-row']), ['header', 0, 1]);
  assert.equal(rows[0].props.sx.bgcolor, '#F5F6FA');
  assert.equal(textOf(rows[0]), 'IndicatorResultPolicy / Assessment');
  assert.equal(textOf(rows[1]), 'DSCR1.46xRegular accounts');
  assert.equal(rows[1].props.sx.gridTemplateColumns.sm, 'repeat(3, minmax(0, 1fr))');
});

test('FieldColumnTable: a short row stretches its last cell over the remaining columns', () => {
  const { FieldColumnTable } = load();
  const tree = FieldColumnTable({ columns: ['A', 'B', 'C'], rows: [['Label', 'Wide value'], ['x', 'y', 'z']] });
  const rows = findAll(tree, (node) => node.props?.['data-row'] !== undefined);
  // children: the cells, then the optional row-actions cell (G45).
  const cells = (row) => row.props.children[0];
  assert.deepEqual(JSON.parse(JSON.stringify(cells(rows[1])[1].props.sx.gridColumn)), { sm: 'span 2' });
  assert.equal(cells(rows[1])[0].props.sx.gridColumn, undefined);
  assert.equal(cells(rows[2])[2].props.sx.gridColumn, undefined);
});

test('FieldColumnTable hideHeader drops the column-title row, keeps the rows', () => {
  const { FieldColumnTable } = load();
  const tree = FieldColumnTable({ columns: ['A', 'B'], rows: [['x', 'y']], hideHeader: true });
  const rows = findAll(tree, (node) => node.props?.['data-row'] !== undefined);
  assert.deepEqual(rows.map((row) => row.props['data-row']), [0]);
});
