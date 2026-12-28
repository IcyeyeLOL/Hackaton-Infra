import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { check } from './spec-check.mjs';

const script = path.join(import.meta.dirname, 'spec-check.mjs');
const found = (text) => check(text).map((f) => `${f.line} ${f.kind}`);
const words = (n) => Array(n).fill('word').join(' ') + '.';

test('open: questions and undecided notes, once per line', () => {
  const text = 'Fine.\n1. Who signs in? When?\nThe price is TBD.\nThis is not decided.';
  assert.deepEqual(found(text), ['2 open', '3 open', '4 open']);
  assert.equal(check(text)[0].what, 'Who signs in?'); // the first question of the line
});

test('no check: missing, empty and placeholder Verification lines', () => {
  const text = [
    'An acceptance criterion (AC).',
    '### AC-001: good', '- Verification: automated test',
    '### AC-002: none', '- Priority: Required',
    '### AC-003: empty', '- Verification:',
    '- AC-004: list item', '- **Verification:** TBD',
  ].join('\n');
  assert.deepEqual(check(text).filter((f) => f.kind === 'no check').map((f) => f.what), ['AC-002', 'AC-003', 'AC-004']);
});

test('unexplained: only the first use has to explain the short form', () => {
  assert.deepEqual(found('A portable document format (PDF). Another PDF.'), []);
  assert.deepEqual(found('SMS (text message) works. SMS again.'), []);
  assert.deepEqual(found('Send a PDF.\nA portable document format (PDF).'), ['1 unexplained']);
});

test('long: over 25 words, across wrapped lines, at the line where it starts', () => {
  assert.deepEqual(found(words(25)), []);
  assert.deepEqual(found(`- ${words(26)}`), ['1 long']);
  assert.deepEqual(found(`Short one. ${'word '.repeat(13)}\n${words(13)}`), ['1 long']);
  assert.deepEqual(found('```\nTBD? PDF\n```'), []);
});

test('command line: exit codes and line numbers', (t) => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'spec-check-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const good = path.join(dir, 'good.md');
  const bad = path.join(dir, 'bad.md');
  writeFileSync(good, 'All settled.\r\n');
  writeFileSync(bad, 'Fine.\r\nWho decides?\r\n');
  assert.match(execFileSync(process.execPath, [script, good], { encoding: 'utf8' }), /good\.md: 0 fault/);
  const run = spawnSync(process.execPath, [script, good, bad], { encoding: 'utf8' });
  assert.equal(run.status, 1);
  assert.match(run.stdout, /line 2: open: Who decides\?/);
  assert.equal(spawnSync(process.execPath, [script, path.join(dir, 'gone.md')]).status, 2);
});

// spec.md keeps the questions that nobody has answered yet, so only those may be listed.
test('spec.md has no faults except its seven open questions', () => {
  const faults = check(readFileSync(path.join(import.meta.dirname, 'spec.md'), 'utf8'));
  assert.deepEqual(faults.filter((f) => f.kind !== 'open'), []);
  assert.equal(faults.length, 7);
});
