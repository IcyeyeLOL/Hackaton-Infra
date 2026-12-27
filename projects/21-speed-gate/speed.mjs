// Speed gate: is the new version faster than the old one, or is it noise?
// Run: node speed.mjs old.mjs new.mjs input.txt [rounds]     Both files export one function that takes the text and gives an answer
//      node speed.mjs [lines] [rounds]                    the built-in example, two ways to count a log
// Guide: README.md in this folder
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { countByStatus as slow } from './parse-slow.mjs';
import { countByStatus as fast } from './parse-fast.mjs';

const CODES = ['200', '200', '200', '200', '201', '204', '301', '304', '400', '401', '404', '500'];

export function makeLog(lines, seed) {
  let state = seed >>> 0;
  const next = (n) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor((state / 2 ** 32) * n);
  };
  return Array.from({ length: lines }, (_, i) =>
    `${i} "GET /item/${next(1000)} HTTP/1.1" ${CODES[next(CODES.length)]} ${next(5000)}`).join('\n');
}

const median = (times) => {
  const sorted = times.toSorted((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

// Pure: the noise band is the range the old version covered on its own.
export function verdict(oldTimes, newTimes) {
  if (oldTimes.length < 5 || newTimes.length < 5) throw new Error('need at least 5 rounds per side');
  const band = [Math.min(...oldTimes), Math.max(...oldTimes)];
  const result = { old: median(oldTimes), new: median(newTimes), band };
  result.verdict = result.new < band[0] ? 'FASTER' : result.new > band[1] ? 'SLOWER' : 'NOISE';
  return result;
}

export function compare(log, oldFn, newFn, rounds) {
  const expected = JSON.stringify(oldFn(log));
  if (JSON.stringify(newFn(log)) !== expected) throw new Error('refused: the two versions give different answers');
  const sides = [{ fn: oldFn, times: [] }, { fn: newFn, times: [] }];
  for (let round = 0; round < rounds; round++) {
    for (const side of round % 2 ? sides.toReversed() : sides) {
      const start = performance.now();
      const answer = side.fn(log);
      side.times.push(performance.now() - start);
      if (JSON.stringify(answer) !== expected) throw new Error('refused: an answer changed between rounds');
    }
  }
  return verdict(sides[0].times, sides[1].times);
}

if (process.argv[1] === import.meta.filename) {
  const args = process.argv.slice(2), own = /\.m?js$/.test(args[0] ?? '');
  const from = async (file) => { const m = await import(pathToFileURL(path.resolve(file))); return m.default ?? Object.values(m).find((v) => typeof v === 'function'); };
  const [lines = 200_000] = own ? [] : args.map(Number), rounds = Number(args[own ? 3 : 1] ?? 15);
  const r = own ? compare(readFileSync(args[2], 'utf8'), await from(args[0]), await from(args[1]), rounds) : compare(makeLog(lines, 42), slow, fast, rounds);
  const ms = (n) => n.toFixed(1);
  console.log(`${own ? `${args[0]} against ${args[1]} on ${args[2]}` : `built-in example, ${lines} lines`}, ${rounds} rounds a side, node ${process.version}`);
  console.log(`old median ${ms(r.old)} ms (range ${ms(r.band[0])} to ${ms(r.band[1])}), new median ${ms(r.new)} ms`);
  console.log(`${r.verdict}, ${(r.old / r.new).toFixed(2)}x by medians`);
}
