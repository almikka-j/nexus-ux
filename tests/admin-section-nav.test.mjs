import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const jsx = (type, props) => ({ type, props: props ?? {} });

function load({ active } = {}) {
  const calls = [];
  const source = readFileSync(new URL('../src/components/admin-ui/admin-section-nav.tsx', import.meta.url), 'utf8');
  const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  const exports = {};
  const scrolled = [];
  runInNewContext(output, {
    exports,
    document: { getElementById: (id) => ({ scrollIntoView: () => scrolled.push(id) }) },
    require(name) {
      if (name === 'react') return { useState: (initial) => [active ?? initial, (v) => calls.push(v)], useEffect: () => {} };
      if (name === 'react/jsx-runtime') return { jsx, jsxs: jsx, Fragment: 'Fragment' };
      if (name.startsWith('@mui/material/')) return { default: name.split('/').at(-1) };
      if (name === 'src/components/iconify') return { Iconify: 'Iconify' };
      assert.fail(`Unexpected import: ${name}`);
    },
  });
  return { exports, calls, scrolled };
}

function findAll(node, predicate, found = []) {
  if (!node || typeof node !== 'object') return found;
  if (Array.isArray(node)) { node.forEach((child) => findAll(child, predicate, found)); return found; }
  if (predicate(node)) found.push(node);
  findAll(node.props?.children, predicate, found);
  return found;
}

const ITEMS = [{ id: 'a', label: 'Header' }, { id: 'b', label: 'I. Summary' }];

test('AdminSectionNav lists the sections, highlights the active one and jumps on click', () => {
  const { exports, calls, scrolled } = load({ active: 'b' });
  const tree = exports.AdminSectionNav({ items: ITEMS });
  const buttons = findAll(tree, (node) => node.type === 'ButtonBase');
  assert.equal(buttons.length, 2);
  assert.equal(buttons[1].props.sx.bgcolor, '#F5F7FF');
  assert.equal(buttons[0].props.sx.bgcolor, 'transparent');
  buttons[0].props.onClick();
  assert.deepEqual(calls, ['a']);
  assert.deepEqual(scrolled, ['a']);
});
