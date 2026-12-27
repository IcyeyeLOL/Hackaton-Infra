import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { verdict, makeLog, compare } from './speed.mjs';
import { countByStatus as slow } from './parse-slow.mjs';
import { countByStatus as fast } from './parse-fast.mjs';

const old = [100, 104, 98, 102, 110];

test('verdict is FASTER or SLOWER only outside the old version\'s own spread', () => {
  assert.equal(verdict(old, [50, 52, 51, 49, 50]).verdict, 'FASTER');
  assert.equal(verdict(old, [150, 152, 151, 149, 150]).verdict, 'SLOWER');
  assert.equal(verdict(old, [99, 99, 99, 99, 99]).verdict, 'NOISE');
  assert.equal(verdict(old, [98, 98, 98, 98, 98]).verdict, 'NOISE');
  assert.equal(verdict(old, [1, 1, 500, 500, 500]).verdict, 'SLOWER');
});

test('too few rounds give no verdict', () => {
  assert.throws(() => verdict([1, 2], [1, 2]), /at least 5/);
});

test('the log is repeatable and both versions agree on it', () => {
  const log = makeLog(2000, 7);
  assert.equal(log, makeLog(2000, 7));
  assert.notEqual(log, makeLog(2000, 8));
  const counts = fast(`${log}\nnot a log line`);
  assert.deepEqual(slow(`${log}\nnot a log line`), counts);
  assert.equal(Object.values(counts).reduce((a, b) => a + b), 2000);
  // only the first status on a line counts, and a repeated call starts from the top
  const twice = 'a" 200 b" 404 c\nd" 500 ';
  for (const count of [slow, fast, fast]) assert.deepEqual(count(twice), { 200: 1, 500: 1 });
});

test('your own two versions are timed on your own input, from any folder', (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), 'speed-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const run = (...args) => spawnSync(process.execPath, [path.join(import.meta.dirname, 'speed.mjs'), ...args], { cwd: dir, encoding: 'utf8' });
  writeFileSync(path.join(dir, 'input.txt'), 'abc '.repeat(2000));
  writeFileSync(path.join(dir, 'old.mjs'), 'export function words(t) { let n = 0; for (let i = 0; i < 300; i++) n = t.split(" ").length; return n; }');
  writeFileSync(path.join(dir, 'new.mjs'), 'export default (t) => t.split(" ").length;');
  const r = run('old.mjs', 'new.mjs', 'input.txt', '7');
  assert.match(r.stdout, /^old\.mjs against new\.mjs on input\.txt, 7 rounds a side/, r.stderr);
  assert.match(r.stdout, /FASTER/);
  assert.match(run('100', '5').stdout, /^built-in example, 100 lines, 5 rounds/);
});

test('versions that disagree are not timed', () => {
  let calls = 0;
  const wrong = () => { calls += 1; return { 200: 0 }; };
  assert.throws(() => compare(makeLog(100, 1), slow, wrong, 5), /different answers/);
  assert.equal(calls, 1);
  // right on the pre-check, wrong once the timing starts
  let runs = 0;
  const drifts = (log) => (runs++ ? {} : slow(log));
  assert.throws(() => compare(makeLog(100, 1), slow, drifts, 5), /changed between rounds/);
});
