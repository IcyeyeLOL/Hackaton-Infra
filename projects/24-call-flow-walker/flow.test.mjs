import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { paths, walk } from './flow.mjs';

const file = (name) => path.join(import.meta.dirname, name);
const load = async (name) => JSON.parse(await readFile(file(name), 'utf8'));
const run = (...args) => spawnSync(process.execPath, [file('flow.mjs'), ...args], { encoding: 'utf8' });

test('the bad flow reports every planted fault', async () => {
  const found = walk(await load('flow-bad.json')).map((f) => `${f.kind}: ${f.state}`);
  // Exact list: an extra report is as wrong as a missed one.
  assert.deepEqual(found.sort(), [
    'cannot reach goodbye or person: confirmBook',
    'cannot reach goodbye or person: hold',
    'cannot reach goodbye or person: hours',
    'missing target: greet',
    'no silence handler: askTime',
    'no silence handler: confirmBook',
    'no unknown handler: askDay',
    'no unknown handler: confirmBook',
    'no way out: confirmBook',
    'silence loops forever: hold',
    'silence loops forever: hours',
    'unreachable: booked',
    'unreachable: bye',
    'unreachable: cancelled',
    'unreachable: confirmCancel',
  ]);
});

test('the good flow is clean and every ending has a path', async () => {
  const flow = await load('flow-good.json');
  assert.deepEqual(walk(flow), []);
  assert.deepEqual([...new Set(paths(flow).map((p) => p.end.say))].length, 4);
});

test('--script prints calls for a good flow and refuses a bad one', () => {
  const good = run(file('flow-good.json'), '--script');
  assert.equal(good.status, 0);
  assert.match(good.stdout, /Call 1\n  Line: Book, cancel, or hours\?\n  You:  book/);
  const bad = run(file('flow-bad.json'), '--script');
  assert.equal(bad.status, 1);
  assert.doesNotMatch(bad.stdout, /Call 1/);
});

// Found while collecting what every example prints: without a file it crashed.
test('without a file it walks the good flow', () => {
  assert.equal(run().stdout.trim(), 'no faults');
  assert.match(run('--script').stdout, /^Call 1\n/);
});

// Found by reading one call aloud: answering "Anything else?" with "book" went to a person.
test('a caller can book or cancel after hearing the hours', async () => {
  const { states } = await load('flow-good.json');
  assert.equal(states.hours.on.book, 'askDay');
  assert.equal(states.hours.on.cancel, 'confirmCancel');
});

// Found by tracing the printed calls by hand: saying nothing looped forever and the walker passed it.
test('a caller who stays silent must reach an ending', async () => {
  const loop = { start: 'ask', states: { ask: { on: { yes: 'bye', silence: 'ask', unknown: 'bye' } }, bye: { end: 'goodbye' } } };
  assert.deepEqual(walk(loop), [{ kind: 'silence loops forever', state: 'ask', detail: '' }]);
  assert.deepEqual(walk(await load('flow-good.json')), []);
});
