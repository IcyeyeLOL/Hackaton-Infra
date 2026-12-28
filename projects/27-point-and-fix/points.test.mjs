import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { check } from './points.mjs';

const state = (answer) => check('### 1. icon\r\n', 'old text', 'old text new text', { 1: answer })[0].state;
const run = (...args) => spawnSync(process.execPath, [join(import.meta.dirname, 'points.mjs'), ...args], { encoding: 'utf8' });

test('a new proof is done', () => assert.equal(state({ proof: 'new text' }), 'done'));
test('a proof from the old page does not count', () => assert.equal(state({ proof: 'old text' }), 'OPEN'));
test('a proof that is nowhere does not count', () => assert.equal(state({ proof: 'other' }), 'OPEN'));
test('no answer or an empty proof is open', () => {
  for (const answer of [undefined, null, {}, { did: 'x' }, { proof: ' ' }, { proof: 5 }]) assert.equal(state(answer), 'OPEN');
});
test('declined needs a reason', () => {
  assert.equal(state({ declined: 'no motion here' }), 'declined');
  for (const declined of ['', '  ', true]) assert.equal(state({ declined }), 'OPEN');
});

test('the real answers close all five points', () => {
  const { status, stdout } = run();
  assert.equal(status, 0, stdout);
  assert.match(stdout, /5 points, 0 open/);
  assert.equal(stdout.match(/\. done:/g).length, 4);
});

test('exit 1 while a point is open, 2 for an unreadable file', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'points-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, 'answers.json');
  writeFileSync(file, '{}');
  const open = run(file);
  assert.equal(open.status, 1);
  assert.match(open.stdout, /5 points, 5 open/);
  writeFileSync(file, 'not json');
  assert.equal(run(file).status, 2);
});
