import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, existsSync, writeFileSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const script = path.join(import.meta.dirname, 'log.mjs');
const inTemp = (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), 'ailog-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const fail = (...args) => spawnSync(process.execPath, [script, ...args], { cwd: dir, encoding: 'utf8' });
  const run = (...args) => {
    const r = fail(...args);
    assert.equal(r.status, 0, r.stderr);
  };
  const read = (name) => readFileSync(path.join(dir, name), 'utf8');
  return { dir, run, fail, read };
};
const done = ['--goal', 'live updates', '--check', 'stream test'];
const base = ['add', '--what', 'chose SSE', '--why', 'simpler', '--tool', 'Claude Code', ...done];

test('tabs, newlines and formula starts do not break the TSV', (t) => {
  const { run, read } = inTemp(t);
  run('add', '--what', 'a\tb\nc', '--why', '=1+1', '--tool', 'Codex', '--evidence', 'x.mjs:1\r\n', ...done);
  const lines = read('decisions.tsv').trimEnd().split('\n');
  assert.equal(lines.length, 2);
  assert.equal(lines[0], 'ts\tphase\tdecision\twhy\tevidence\tresult\ttool\tgoal\tcheck');
  assert.deepEqual(lines[1].split('\t').slice(2), ['a b c', "'=1+1", 'x.mjs:1', 'open', 'Codex', 'live updates', 'stream test']);
});

test('a row without evidence, goal or check is refused and nothing is written', (t) => {
  const { dir, fail } = inTemp(t);
  const full = [...base, '--evidence', 'a.mjs'];
  for (const flag of ['--evidence', '--goal', '--check']) {
    const at = full.indexOf(flag);
    for (const args of [full.toSpliced(at, 2), full.toSpliced(at + 1, 1, '  \t ')]) {
      const r = fail(...args);
      assert.equal(r.status, 1);
      assert.match(r.stderr, new RegExp(`missing: ${flag.slice(2)}`));
    }
  }
  assert.equal(existsSync(path.join(dir, 'decisions.tsv')), false);
});

test('report counts match the log', (t) => {
  const { dir, run, read } = inTemp(t);
  const log = ['--log', path.join(dir, 'run.tsv')];
  writeFileSync(log[1], ''); // an empty file still gets a header
  run(...base, '--evidence', 'a.mjs', '--result', 'tests pass', ...log);
  run(...base, '--evidence', 'b.mjs', '--result', 'reverted, too slow', ...log);
  run(...base, '--evidence', 'agent 2', '--phase', 'start', ...log);
  run(...base, '--evidence', 'd.txt', '--result', 'INCONCLUSIVE', ...log);
  run('add', '--what', 'drew UI', '--why', 'demo | day', '--tool', 'v0', '--evidence', 'c.png', ...done, ...log);
  run('report', ...log);
  const md = read('AI_PROCESS.md');
  assert.match(md, /4 decisions, 1 checked, 1 thrown away, 2 open\./);
  assert.match(md, /- Claude Code: 3\n- v0: 1\n/);
  assert.equal(md.split('\n').filter((l) => /^\| 2\d{3}-/.test(l)).length, 4);
  assert.match(md, /demo \\\| day/);
  assert.match(md, /- chose SSE: stream test \(tests pass; a\.mjs\)/);
});

test('every row of sample-log.tsv has a goal and a check, and its report counts them all', (t) => {
  const { dir, run, read } = inTemp(t);
  const copy = path.join(dir, 'sample.tsv');
  copyFileSync(path.join(import.meta.dirname, 'sample-log.tsv'), copy);
  const rows = read('sample.tsv').trimEnd().split(/\r?\n/).slice(1).map((line) => line.split('\t'));
  for (const cells of rows) {
    assert.equal(cells.length, 9, cells[2]);
    assert.ok(cells.every(Boolean), cells[2]);
  }
  run('report', '--log', copy);
  assert.match(read('AI_PROCESS.md'), new RegExp(`^${rows.length} decisions`, 'm'));
});
