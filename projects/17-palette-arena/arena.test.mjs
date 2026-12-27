// Run: node --test "projects/17-palette-arena/*.test.mjs"
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { contrast, judge, render } from './arena.mjs';

const read = name => readFileSync(path.join(import.meta.dirname, name), 'utf8');
const palettes = JSON.parse(read('palettes.json'));

test('known contrast values', () => {
  assert.equal(Math.round(contrast('#000000', '#ffffff') * 1000) / 1000, 21);
  assert.ok(Math.abs(contrast('#767676', '#ffffff') - 4.54) < 0.01);
  assert.equal(contrast('#ffffff', '#000000'), contrast('#000000', '#ffffff'));
  assert.throws(() => contrast('red', '#ffffff'), /rrggbb/);
});

test('failing candidates are dropped and the failed pair is named', () => {
  const dropped = judge(palettes).filter(p => p.failed.length);
  assert.deepEqual(dropped.map(p => [p.letter, p.failed.map(f => f.label)]), [
    ['B', ['muted text on background']],
    ['D', ['button text on accent']],
  ]);
});

test('every palette has a heading and body font with fallbacks', () => {
  for (const p of palettes)
    for (const stack of [p.heading, p.body]) assert.match(stack, /^'[^']+', .+, (serif|sans-serif|monospace)$/);
});

test('board handles no survivors and escapes text', () => {
  const bad = { ...palettes[0], muted: palettes[0].bg, name: '<x>' };
  const board = render([bad]);
  assert.match(board, /No palette passed/);
  assert.match(board, /muted text on background is 1\.00/);
  assert.doesNotMatch(board, /<x>/);
});

test('board.html is current: survivors as cards, dropped ones listed', () => {
  const board = read('board.html');
  assert.equal(board, render(palettes));
  assert.equal(board.match(/<section /g).length, 3);
  assert.equal(board.match(/<li>/g).length, 2);
});
