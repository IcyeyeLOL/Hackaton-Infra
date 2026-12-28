import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { check } from './check.mjs';

const at = (file) => path.join(import.meta.dirname, file);
const names = (css) => check(`<style>\n${css}\n</style>`).map((f) => f.name);
const run = (...args) => spawnSync(process.execPath, [at('check.mjs'), ...args], { encoding: 'utf8' });

test('faulty.html has all eight, each on its line', () => {
  const found = check(readFileSync(at('faulty.html'), 'utf8')).map((f) => `${f.line} ${f.name}`);
  assert.deepEqual(found, ['4 transition-all', '4 no-reduced-motion', '5 from-nothing', '6 ease-in', '7 moves-layout',
    '7 no-reduced-motion', '8 too-slow', '8 no-reduced-motion', '9 hover-on-touch', '10 will-change-all']);
});

test('page.html is clean', () => assert.deepEqual(check(readFileSync(at('page.html'), 'utf8')), []));

test('allowed forms are not faults', () => {
  assert.deepEqual(names(`
    @media (hover: hover) and (pointer: fine) { a:hover { color: red } }
    a { transition: opacity 200ms ease-in-out 400ms; transform: scale(0.95); will-change: transform }
    .bar { transform: scaleX(0) }
    /* slow on purpose */
    b { transition: color 2s linear }
    c { width: 10px; transition: opacity .3s cubic-bezier(0.2, 0, 0, 1) }`), []);
});

test('less obvious faults are found', () => {
  assert.deepEqual(names('a { transition: .2s }'), ['transition-all', 'no-reduced-motion']);
  assert.deepEqual(names('@keyframes k { from { margin-left: 0 } }\n@media (prefers-reduced-motion: reduce) {}'), ['moves-layout']);
  assert.deepEqual(names('a { transition-duration: 0.4s }'), ['too-slow']);
});

test('command line: exit codes and default pages', () => {
  const both = run();
  assert.equal(both.status, 1);
  assert.match(both.stdout, /faulty\.html:4 transition-all[\s\S]*page\.html: 0 fault/);
  assert.doesNotMatch(both.stdout, /\\/); // the same on Windows and Linux
  assert.equal(run(at('page.html')).status, 0);
});
