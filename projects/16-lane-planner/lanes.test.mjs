// Run: node --test "projects/16-lane-planner/*.test.mjs"
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { plan, report } from './lanes.mjs';

const task = (id, files, needs = [], owner = id) => ({ id, owner, files, needs });

test('a folder prefix overlaps a file inside it, with or without the slash', () => {
  for (const folder of ['src/app/', 'src/app']) {
    const { overlaps, waves } = plan([task('a', [folder]), task('b', ['src/app/page.tsx'])]);
    assert.deepEqual(overlaps, [{ tasks: ['a', 'b'], path: 'src/app/page.tsx', ordered: false, advice: 'split the file first' }]);
    assert.deepEqual(waves, [['a'], ['b']]);
  }
});

test('src/app does not match src/app2', () => {
  assert.deepEqual(plan([task('a', ['src/app/']), task('b', ['src/app2/x.ts'])]).waves, [['a', 'b']]);
});

test('needs are respected, through a chain', () => {
  const { waves, overlaps } = plan([task('c', ['x.ts'], ['b']), task('b', ['y.ts'], ['a']), task('a', ['x.ts'])]);
  assert.deepEqual(waves, [['a'], ['b'], ['c']]);
  assert.equal(overlaps[0].advice, 'run one after another');
});

test('backslashes and letter case are normalised', () => {
  assert.equal(plan([task('a', ['.\\Src\\db.ts']), task('b', ['src/db.ts'])]).overlaps.length, 1);
});

test('package.json is run in turn, and one owner gets one task per wave', () => {
  assert.equal(plan([task('a', ['package.json']), task('b', ['package.json'])]).overlaps[0].advice, 'run one after another');
  assert.deepEqual(plan([task('a', ['a.ts'], [], 'me'), task('b', ['b.ts'], [], 'me')]).waves, [['a'], ['b']]);
});

test('bad input is rejected', () => {
  assert.throws(() => plan([task('a', [], ['nope'])]), /not a task/);
  assert.throws(() => plan([task('a', [], ['b']), task('b', [], ['a'])]), /cycle/);
});

test('the sample file prints waves and names the shared paths', () => {
  const out = report(JSON.parse(readFileSync(path.join(import.meta.dirname, 'tasks.json'), 'utf8')));
  assert.match(out, /Wave 2: start together\n  lane-code .*\n  lane-tests /);
  assert.match(out, /lane-code and lane-verify share projects\/16-lane-planner\/lanes\.mjs: run one after another/);
});

test('the command line reads a tasks file and prints the report', () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'lanes-'));
  try {
    const file = path.join(dir, 'tasks.json');
    writeFileSync(file, JSON.stringify([task('a', ['x.ts']), task('b', ['x.ts'])]));
    const out = execFileSync(process.execPath, [path.join(import.meta.dirname, 'lanes.mjs'), file], { encoding: 'utf8' });
    assert.match(out, /Wave 2: start together/);
    assert.match(out, /a and b share x\.ts: split the file first/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
