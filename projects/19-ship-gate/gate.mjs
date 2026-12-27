// Ship gate: run the checks side by side, keep each result with a hash of its inputs, say GO or NO-GO.
// Run: node gate.mjs [config.json]   |   node gate.mjs [config.json] --status (reads, runs nothing)
// Guide: README.md in this folder
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';

const { values, positionals } = parseArgs({ allowPositionals: true, options: { status: { type: 'boolean' } } });
const configFile = path.resolve(positionals[0] ?? path.join(import.meta.dirname, 'gate.config.json'));
const root = path.dirname(configFile);
const resultsFile = path.join(root, '.gate-results.json');
const { checks } = JSON.parse(readFileSync(configFile, 'utf8'));
const stored = existsSync(resultsFile) ? JSON.parse(readFileSync(resultsFile, 'utf8')) : {};

// null means an input is missing, or none are declared.
function hashOf({ cmd, inputs = [] }) {
  const files = inputs.map((name) => path.join(root, name));
  if (!files.length || !files.every((f) => existsSync(f))) return null;
  const hash = createHash('sha256').update(JSON.stringify([cmd, inputs]));
  for (const file of files) hash.update(createHash('sha256').update(readFileSync(file)).digest());
  return hash.digest('hex').slice(0, 12);
}

function run(check) {
  const [command, ...args] = check.cmd;
  // With this variable set, a nested "node --test" skips its files and exits 0.
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const before = hashOf(check);
  const start = Date.now();
  return new Promise((done) => {
    const exe = command === 'node' ? process.execPath : command;
    execFile(exe, args, { cwd: root, env, timeout: 60_000 }, (error, stdout, stderr) => {
      const output = `${stdout}${stderr}`;
      const summary = output.match(/(?:ℹ|#) pass \d+/)?.[0].slice(2);
      done({
        hash: before === hashOf(check) ? before : 'changed-during-run',
        code: error ? (error.code ?? error.signal) : 0,
        // "pass 0": all skipped. A top-level test named like a file: node's stand-in for a file with no tests.
        zeroRun: /^(?:ℹ|#) pass 0\s*$/m.test(output) || /^(?:✔|ok \d+ -) .*\.[cm]?js(?: \(|$)/m.test(output),
        seen: summary ?? output.trim().split('\n').at(-1)?.slice(0, 80) ?? '',
        ms: Date.now() - start,
        at: new Date().toISOString(),
      });
    });
  });
}

function verdict(check) {
  const result = stored[check.name];
  const now = hashOf(check);
  if (now === null) return 'MISSING';
  if (!result) return 'NOT-RUN';
  if (result.code !== 0) return 'FAIL';
  if (result.zeroRun) return 'ZERO-RUN';
  return result.hash === now ? 'PASS' : 'STALE';
}

if (!values.status) {
  const results = await Promise.all(checks.map(run));
  checks.forEach((check, i) => { stored[check.name] = results[i]; });
  writeFileSync(resultsFile, `${JSON.stringify(stored, null, 2)}\n`);
}
let go = checks.length > 0;
for (const check of checks) {
  const state = verdict(check);
  const r = stored[check.name];
  go &&= state === 'PASS';
  console.log(`${state} ${check.name}: ${r ? `exit ${r.code}, "${r.seen}", inputs ${r.hash}, ${r.ms} ms, at ${r.at}` : 'no stored result'}`);
}
console.log(go ? 'GO' : 'NO-GO');
process.exitCode = go ? 0 : 1;
