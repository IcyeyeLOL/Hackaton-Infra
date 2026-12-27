import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { line, toUtc, upcoming } from './board.mjs';

const entries = JSON.parse(await readFile(path.join(import.meta.dirname, 'deadlines.json'), 'utf8'));
const iso = (ms) => new Date(ms).toISOString();
const ny = 'America/New_York';

// Regression: a fixed UTC minus 5 showed this as 18:00.
test('31 March 2027 17:00 New York shows as 17:00, not 18:00', () => {
  const [e] = upcoming([{ date: '2027-03-31', time: '17:00', zone: ny }], Date.parse('2027-03-30T12:00:00Z'), ny);
  assert.match(line(e, ny), /Mar 31, 17:00 EDT/);
});

test('both sides of the March 14 change, and Kolkata', () => {
  assert.equal(iso(toUtc('2027-03-13', '17:00', ny)), '2027-03-13T22:00:00.000Z');
  assert.equal(iso(toUtc('2027-03-14', '17:00', ny)), '2027-03-14T21:00:00.000Z');
  assert.equal(iso(toUtc('2027-01-08', '23:59', 'Asia/Kolkata')), '2027-01-08T18:29:00.000Z');
});

test('a clock time skipped by the change is refused', () => {
  assert.throws(() => toUtc('2027-03-14', '02:30', ny), /does not exist/);
  assert.throws(() => toUtc('2027-03-28', '02:30', 'Europe/Berlin'), /does not exist/);
});

test('a clock time that happens twice means the earlier one, on both sides of UTC', () => {
  assert.equal(iso(toUtc('2027-11-07', '01:30', ny)), '2027-11-07T05:30:00.000Z');
  assert.equal(iso(toUtc('2027-10-31', '02:30', 'Europe/Berlin')), '2027-10-31T00:30:00.000Z');
});

test('an untimed entry works where the viewer has no midnight that day', () => {
  const [e] = upcoming([{ date: '2027-03-14' }], Date.parse('2027-03-12T12:00:00Z'), 'America/Havana');
  assert.equal(e.daysLeft, 2);
});

test('soonest first, passed entries gone, untimed ones get no hour', () => {
  const list = upcoming(entries, Date.parse('2027-02-08T12:00:00Z'), 'UTC');
  assert.deepEqual(list.map((e) => e.what), ['video link', 'submit', 'results']);
  assert.equal(list[0].daysLeft, 0);
  assert.match(line(list[0], 'UTC'), /time not confirmed/);
  assert.doesNotMatch(line(list[0], 'UTC'), /\d\d:\d\d/);
});

test('days left counts local calendar days across the change', () => {
  const [e] = upcoming([{ date: '2027-03-15', time: '00:30', zone: ny }], toUtc('2027-03-13', '23:30', ny), ny);
  assert.equal(e.daysLeft, 2);
});

test('the command prints every sample entry from --now', () => {
  const out = execFileSync(process.execPath, [path.join(import.meta.dirname, 'board.mjs'), '--now', '2027-01-01T00:00:00Z'], { encoding: 'utf8' });
  assert.equal(out.trim().split('\n').length, entries.length);
});
