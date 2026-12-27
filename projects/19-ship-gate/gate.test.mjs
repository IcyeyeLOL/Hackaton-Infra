import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { appendFileSync, cpSync, mkdirSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const script = path.join(import.meta.dirname, 'gate.mjs');
const inTemp = (t, checks, files = {}) => {
  const dir = mkdtempSync(path.join(tmpdir(), 'gate-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const put = (name, text) => writeFileSync(path.join(dir, name), text);
  for (const [name, text] of Object.entries(files)) put(name, text);
  put('gate.config.json', JSON.stringify({ checks }));
  const gate = (...args) => spawnSync(process.execPath, [script, path.join(dir, 'gate.config.json'), ...args], { encoding: 'utf8' });
  return { put, gate };
};
const check = (name, ...args) => ({ name, cmd: ['node', ...args], inputs: ['app.mjs'] });

test('GO on a pass, STALE and NO-GO once an input changes', (t) => {
  const { put, gate } = inTemp(t, [check('syntax', '--check', 'app.mjs')], { 'app.mjs': 'export const a = 1;\n' });
  assert.equal(gate('--status').status, 1);
  assert.match(gate().stdout, /PASS syntax[\s\S]*\nGO\n/);
  assert.match(gate('--status').stdout, /\nGO\n/);
  put('app.mjs', 'export const a = 2;\n');
  const after = gate('--status');
  assert.equal(after.status, 1);
  assert.match(after.stdout, /STALE syntax[\s\S]*NO-GO/);
});

test('a failing test file is FAIL even when the gate runs inside node --test', (t) => {
  const red = "import { test } from 'node:test';\ntest('x', () => { throw new Error('boom'); });\n";
  const r = inTemp(t, [check('tests', '--test', 'app.mjs')], { 'app.mjs': red }).gate();
  assert.equal(r.status, 1);
  assert.match(r.stdout, /FAIL tests/);
});

test('a test command that ran zero tests is not a pass', (t) => {
  const r = inTemp(t, [check('tests', '--test', 'nothing/*.test.mjs')], { 'app.mjs': '' }).gate();
  assert.equal(r.status, 1);
  assert.match(r.stdout, /ZERO-RUN tests/);
});

for (const [name, source] of [
  ['only skipped tests', "import { test } from 'node:test';\ntest.skip('x', () => {});\n"],
  ['no tests at all', 'export const a = 1;\n'],
]) {
  test(`a test file with ${name} is not a pass`, (t) => {
    const r = inTemp(t, [check('tests', '--test', 'app.mjs')], { 'app.mjs': source }).gate();
    assert.equal(r.status, 1);
    assert.match(r.stdout, /ZERO-RUN tests/);
  });
}

test('the real config turns every check STALE when the contract schema changes', (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), 'gate-real-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const twin = path.join(dir, '10-twilio-twin');
  const config = path.join(dir, '19-ship-gate', 'gate.config.json');
  cpSync(path.join(import.meta.dirname, '..', '10-twilio-twin'), twin, { recursive: true });
  mkdirSync(path.dirname(config));
  cpSync(path.join(import.meta.dirname, 'gate.config.json'), config);
  const gate = (...args) => spawnSync(process.execPath, [script, config, ...args], { encoding: 'utf8' }).stdout;
  assert.match(gate(), /\nGO\n/);
  appendFileSync(path.join(twin, 'tests', 'contracts', 'twilio', 'voice-webhook.schema.json'), '\n');
  const after = gate('--status');
  assert.equal(after.match(/^STALE /gm)?.length, 2, after);
});

test('no checks, no inputs or a missing input can never be GO', (t) => {
  assert.equal(inTemp(t, []).gate().status, 1);
  assert.equal(inTemp(t, [{ name: 'a', cmd: ['node', '-v'], inputs: [] }]).gate().status, 1);
  assert.match(inTemp(t, [check('a', '-v')]).gate().stdout, /MISSING a[\s\S]*NO-GO/);
});

test('checks run side by side', (t) => {
  // Each script waits for the other one's marker, so running them one after another fails.
  const meet = (mine, other) => `import { writeFileSync, existsSync } from 'node:fs';
writeFileSync('${mine}', '');
const end = Date.now() + 1500;
while (!existsSync('${other}')) if (Date.now() > end) process.exit(1);`;
  const { gate } = inTemp(t, [check('a', 'a.mjs'), check('b', 'b.mjs')],
    { 'app.mjs': '', 'a.mjs': meet('a.flag', 'b.flag'), 'b.mjs': meet('b.flag', 'a.flag') });
  assert.equal(gate().status, 0);
});
