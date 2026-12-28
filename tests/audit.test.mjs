import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { audit, auditFile, parseCss } from '../skills/not-ai-looking/scripts/audit.mjs';

const here = (f) => fileURLToPath(new URL(f, import.meta.url));
const codes = (html) => audit(html).map((t) => t.code);
const css = (rules, lang = 'en', body = '') => codes(`<html lang="${lang}"><style>${rules}</style><body>${body}</body></html>`);

test('the generic page shows every tell except the Arabic one', () => {
  const got = auditFile(here('generic.html')).map((t) => t.code).sort();
  assert.deepEqual(got, ['big-numbers', 'dead-links', 'emoji-icons', 'endless-motion', 'equal-cards', 'glass', 'glow', 'gradient-text', 'grid-lines', 'hover-lift',
    'numbered-labels', 'placeholder-text', 'purple-gradient', 'side-stripe', 'stock-phrases', 'tiny-labels', 'very-round']);
});

test('the calm page shows none', () => assert.deepEqual(auditFile(here('calm.html')), []));

test('lines point to the right place', () => {
  const t = auditFile(here('generic.html'));
  const line = (c) => t.find((x) => x.code === c).places[0];
  assert.equal(line('gradient-text').line, 10);
  assert.equal(line('glass').line, 13);
  assert.equal(line('placeholder-text').line, 20);
  assert.deepEqual([line('side-stripe').file, line('side-stripe').line], ['generic.css', 2]);
});

test('letter spacing matters only on Arabic text', () => {
  assert.deepEqual(css('h1{letter-spacing:-.02em}', 'ar', '<h1>عنوان الصفحة</h1>'), ['spaced-arabic']);
  assert.deepEqual(css('h1{letter-spacing:-.02em}', 'en', '<h1>Title</h1>'), []);
  assert.deepEqual(css('.x{letter-spacing:.1em}', 'ar', '<h1>عنوان</h1><b class="x">ABC</b>'), []);
});

test('shadows: a glow is centred, wide and coloured', () => {
  assert.deepEqual(css('a{box-shadow:0 0 30px #7c3aed}'), ['glow']);
  assert.deepEqual(css('a{box-shadow:0 0 30px rgba(0,0,0,.3)}'), []);
  assert.deepEqual(css('a{box-shadow:0 20px 40px #7c3aed33}'), []);
  assert.deepEqual(css('a{box-shadow:0 0 0 3px #7c3aed}'), []);
});

test('gradients: only purple to blue is a tell', () => {
  assert.deepEqual(css('a{background:linear-gradient(#0a5,#fd0)}'), []);
  assert.deepEqual(css('a{background:#7c3aed}'), []);
  assert.deepEqual(css('a{background:linear-gradient(hsl(260 80% 50%),hsl(300 80% 50%))}'), ['purple-gradient']);
});

test('CSS reader opens media queries and skips keyframes', () => {
  assert.deepEqual(parseCss('@import "x.css"; a{b:c} @media print{.p{d:e}} @keyframes k{to{f:g}} .q{h:var(--z,1px)}').map((r) => r.selector), ['a', '.p', '.q']);
  assert.deepEqual(parseCss('a{color:var(--a)} :root{--a:var(--b);--b:var(--a)}').length, 2);
});

test('command line', () => {
  const run = (...a) => spawnSync(process.execPath, [here('../skills/not-ai-looking/scripts/audit.mjs'), ...a], { encoding: 'utf8' });
  assert.equal(run(here('calm.html')).status, 0);
  assert.equal(run(here('generic.html')).status, 1);
  assert.equal(Object.keys(JSON.parse(run(here('generic.html'), '--json').stdout)).length, 1);
  assert.equal(run('none.html').status, 2);
  assert.equal(run().status, 2);
});
