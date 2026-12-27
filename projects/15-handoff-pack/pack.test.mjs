import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const script = path.join(import.meta.dirname, 'pack.mjs');
const inTemp = (t) => {
  const home = mkdtempSync(path.join(tmpdir(), 'pack-')), dir = path.join(home, 'entry');
  mkdirSync(dir);
  t.after(() => rmSync(home, { recursive: true, force: true }));
  // Keep the machine's git config, hooks and any parent repository out of the test.
  const env = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', GIT_CEILING_DIRECTORIES: tmpdir() };
  const git = (...args) => execFileSync('git', args, { cwd: dir, env, encoding: 'utf8' });
  const put = (name, text) => writeFileSync(path.join(dir, name), text);
  const pack = (...args) => {
    execFileSync(process.execPath, [script, dir, ...args], { env, encoding: 'utf8' });
    return readFileSync(path.join(home, 'HANDOFF-entry.md'), 'utf8');
  };
  const say = (...args) => execFileSync(process.execPath, [script, dir, ...args], { env, encoding: 'utf8' });
  return { dir, git, put, pack, say };
};

test('compact advice: not without a next step, yes with one, no mid-step', (t) => {
  const { git, put, say } = inTemp(t);
  assert.match(say(), /Compact: not yet/);
  assert.match(say('--focus', 'the second route'), /Compact: yes, run \/compact Focus on the second route/);
  git('init', '-q');
  put('wip.js', 'x\n');
  assert.match(say('--focus', 'the second route'), /Compact: no, 1 changed file/);
});

test('a repository gives branch, last 5 commits, changes and shortcut comments', (t) => {
  const { git, put, pack } = inTemp(t);
  git('init', '-q', '-b', 'demo');
  git('config', 'user.name', 'Test User');
  git('config', 'user.email', 'test@example.invalid');
  for (let i = 1; i <= 7; i++) {
    put(`f${i}.js`, `// shortcut: in memory only ${i}\n`);
    git('add', '.');
    git('commit', '-q', '-m', `step ${i}`);
  }
  put('a.test.js', '// shortcut: fixture text\n');
  put('new.js', 'x\n');
  put('state.json', JSON.stringify({ goal: 'ship demo', done: ['api'], next: ['ui'], blocked: [] }));
  const md = pack('--focus', 'add a second route');
  assert.match(md, /Next session: add a second route/);
  assert.match(md, /Branch: demo/);
  assert.match(md, /step 7/);
  assert.doesNotMatch(md, /step 2\b/);
  assert.match(md, /\?\? new\.js/);
  assert.match(md, /f1\.js:1 in memory only 1/);
  assert.match(md, /- Open\. ui/);
  assert.doesNotMatch(md, /fixture text/);
});

test('huge input stays within 60 lines and says what was left out', (t) => {
  const { dir, put, pack } = inTemp(t);
  mkdirSync(path.join(dir, 'node_modules'));
  put('node_modules/dep.js', '// shortcut: not ours\n');
  put('big.js', Array.from({ length: 90 }, (_, i) => `// shortcut: item ${i}`).join('\n'));
  const many = Array.from({ length: 40 }, (_, i) => `task ${i}`);
  put('state.json', JSON.stringify({ done: many, next: many, blocked: many }));
  const md = pack();
  assert.ok(md.trimEnd().split('\n').length <= 60);
  assert.match(md, /Not a git repository/);
  assert.match(md, /Left out: done 34, next 34, blocked 36, shortcuts 82/);
  assert.doesNotMatch(md, /not ours/);
});

test('keys, passwords, emails and phone numbers are redacted', (t) => {
  const { put, pack } = inTemp(t);
  const secrets = [['sk', 'x'.repeat(24)].join('-'), 'hunter2', 'someone@example.invalid', '+1 202 555 0143', '202-555-0187'];
  put('state.json', JSON.stringify({ goal: `${secrets[0]} password=${secrets[1]}`, done: secrets.slice(2) }));
  const md = pack();
  for (const secret of secrets) assert.ok(!md.includes(secret), secret);
});

test('an empty folder works, and the file lies next to it, never inside', (t) => {
  const { dir, pack } = inTemp(t);
  assert.match(pack(), /Goal: not recorded/);
  assert.deepEqual(readdirSync(dir), []);
});
