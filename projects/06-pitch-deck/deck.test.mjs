// Run: node --test "projects/06-pitch-deck/*.test.mjs"
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { check } from './deck-check.mjs';

const html = readFileSync(path.join(import.meta.dirname, 'deck.html'), 'utf8');

test('six slides pass the word, time and filler limits', () => {
  const result = check(html);
  assert.equal(result.slides.length, 6);
  assert.deepEqual(result.problems, []);
});

test('the gate fails a slide that breaks the limits', () => {
  const bad = `<section class="slide"><p>${'word '.repeat(31)}really</p><aside class="notes">${'talk '.repeat(421)}</aside></section>`;
  assert.equal(check(bad).problems.length, 3);
  assert.deepEqual(check('<main></main>').problems, ['no slides found']);
});

test('your own deck and time limit are checked, from any folder', (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), 'deck-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const run = (...args) => spawnSync(process.execPath, [path.join(import.meta.dirname, 'deck-check.mjs'), ...args], { cwd: dir, encoding: 'utf8' });
  writeFileSync(path.join(dir, 'deck.html'), `<section class="slide"><h1>Mine</h1><aside class="notes">${'talk '.repeat(200)}</aside></section>`);
  assert.equal(run('deck.html').status, 0);
  assert.match(run('deck.html', '1').stdout, /talk is 1\.4 minutes \(max 1\)/);
  assert.match(run().stdout, /This is the built-in example/);
});

test('navigation, progress, timer, fit and print rules are present', () => {
  for (const part of ['ArrowRight', 'ArrowLeft', "addEventListener('click'", "addEventListener('wheel'", "addEventListener('touchend'",
    'id="bar"', "=== 't'", 'height:100dvh', '@media print', 'prefers-reduced-motion'])
    assert.ok(html.includes(part), part);
});

test('key presses that arrive during a scroll still count', () => {
  const on = {}, targets = [];
  const slides = Array.from({ length: 6 }, (_, i) => ({ classList: { add() {} }, scrollIntoView: () => targets.push(i) }));
  let observed;
  const document = { querySelectorAll: () => slides, getElementById: () => ({ style: {} }) };
  const Observer = class { constructor(cb) { observed = cb; } observe() {} };
  new Function('document', 'IntersectionObserver', 'addEventListener', 'setInterval', html.match(/<script>([\s\S]*?)<\/script>/)[1])(
    document, Observer, (type, fn) => on[type] = fn, () => {});
  const right = () => on.keydown({ key: 'ArrowRight', preventDefault() {} });
  right();
  right();
  observed([{ isIntersecting: true, target: slides[1] }]); // passing slide 2 on the way to slide 3
  right();
  assert.deepEqual(targets, [1, 2, 3]);
});
