import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const script = path.join(import.meta.dirname, 'lessons.mjs');
const inTemp = (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), 'lessons-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const run = (...args) => spawnSync(process.execPath, [script, ...args], { cwd: dir, encoding: 'utf8' });
  const rules = () => readFileSync(path.join(dir, 'RULES.md'), 'utf8');
  return { dir, run, rules };
};

test('one occurrence is not promoted', (t) => {
  const { dir, run } = inTemp(t);
  run('add', '--tag', 'webhook', '--text', 'verify the signature first');
  assert.match(run('review').stdout, /webhook \(1\)/);
  assert.equal(existsSync(path.join(dir, 'RULES.md')), false);
});

test('second occurrence is promoted once, even after review runs again', (t) => {
  const { run, rules } = inTemp(t);
  run('add', '--tag', 'webhook', '--text', 'verify the signature first');
  run('add', '--tag', 'Webhook', '--text', 'reply 200 before\nslow work');
  assert.match(run('review').stdout, /promoted: webhook/);
  const first = rules();
  run('add', '--tag', 'webhook', '--text', 'a third time');
  assert.doesNotMatch(run('review').stdout, /promoted:/);
  assert.equal(rules(), first);
  assert.equal(first.match(/\[webhook\]/g).length, 1);
  assert.match(first, /reply 200 before slow work.*make this a test\)/);
});

test('the suggested check fits the lesson: hook, test or judgement', (t) => {
  const { run, rules } = inTemp(t);
  const lessons = {
    action: ['ran the suite late', 'run tests before every commit'],
    value: ['NaN got through', 'refuse NaN delays'],
    style: ['a variable called x', 'prefer names a reader understands'],
  };
  for (const [tag, texts] of Object.entries(lessons)) {
    for (const text of texts) run('add', '--tag', tag, '--text', text);
  }
  run('review');
  assert.match(rules(), /\[action\] .*make this a hook\)/);
  assert.match(rules(), /\[value\] .*make this a test\)/);
  assert.match(rules(), /\[style\] IMPORTANT: .*earlier case: a variable called x\)/);
});

test('a hand-written RULES.md is kept, and a tag inside another is not confused', (t) => {
  const { dir, run, rules } = inTemp(t);
  writeFileSync(path.join(dir, 'RULES.md'), '# mine\n- [web] old rule');
  for (const tag of ['we', 'we']) run('add', '--tag', tag, '--text', 'x');
  run('review');
  assert.match(rules(), /^# mine\n- \[web\] old rule\n- \[we\] x/);
});

// Each tag came up in two of three build notes of earlier examples.
const samples = [
  ['weak-check', 'checking that an evidence file exists does not show that it backs the claim'],
  ['weak-check', 'two sides sharing one algorithm can agree and both be wrong: pin fixed vectors'],
  ['input-range', 'validate a configured URL: reject http and handle a trailing slash'],
  ['input-range', 'refuse Infinity and NaN delays: the timer fires after 1 ms'],
  ['inherited-bug', 'the first version read the request body unsafely: recheck what you carry over'],
  ['inherited-bug', 'the old usage example counted an HTTP error as success: recheck examples too'],
];

test('sample lessons from earlier examples: each repeated tag becomes one rule', (t) => {
  const { run, rules } = inTemp(t);
  for (const [tag, text] of samples) run('add', '--tag', tag, '--text', text);
  run('review');
  run('review');
  const promoted = [...rules().matchAll(/^- \[(.+?)\]/gm)].map((m) => m[1]);
  assert.deepEqual(promoted, ['weak-check', 'input-range', 'inherited-bug']);
});

test('add without a tag or a text is refused', (t) => {
  const { run } = inTemp(t);
  assert.equal(run('add', '--tag', 'a').status, 1);
  assert.equal(run('add', '--text', 'b').status, 1);
});
