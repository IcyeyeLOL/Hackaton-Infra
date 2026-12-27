// Walk a phone call flow: report broken states, or print the paths to read aloud.
// Run: node flow.mjs flow-good.json [--script]
// Guide: README.md in this folder
// A state is a turn { say, on: { event: next } } or an ending { say, end: 'goodbye' | 'person' }.
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const nexts = (state) => Object.values(state.on ?? {});

export function walk({ start, states }) {
  const has = (name) => Object.hasOwn(states, name);
  const names = Object.keys(states);

  const reached = new Set(has(start) ? [start] : []);
  for (const name of reached) for (const next of nexts(states[name])) if (has(next)) reached.add(next);

  // Grow backwards from the endings until nothing new can reach one.
  const finishes = new Set(names.filter((n) => states[n].end));
  for (let size = -1; size !== finishes.size;) {
    size = finishes.size;
    for (const n of names) if (nexts(states[n]).some((next) => finishes.has(next))) finishes.add(n);
  }

  const faults = [];
  const report = (kind, state, detail = '') => faults.push({ kind, state, detail });
  if (!has(start)) report('missing target', 'start', start);
  for (const name of names) {
    const state = states[name];
    if (!reached.has(name)) report('unreachable', name);
    for (const [event, next] of Object.entries(state.on ?? {})) {
      if (!has(next)) report('missing target', name, `${event} -> ${next}`);
    }
    if (state.end) continue;
    if (!nexts(state).some((next) => next !== name)) report('no way out', name);
    for (const event of ['silence', 'unknown']) if (!state.on?.[event]) report(`no ${event} handler`, name);
    if (!finishes.has(name)) report('cannot reach goodbye or person', name);
    const quiet = new Set();
    let at = name;
    while (has(at) && !states[at].end && !quiet.has(at)) {
      quiet.add(at);
      at = states[at].on?.silence;
    }
    if (quiet.has(at)) report('silence loops forever', name);
  }
  return faults;
}

// Every route from start to an ending that never visits a state twice. Call walk() first.
export function paths({ start, states }) {
  const found = [];
  const step = (name, seen, turns) => {
    const state = states[name];
    if (state.end) return found.push({ turns, end: state });
    for (const [event, next] of Object.entries(state.on)) {
      if (event === 'silence' || event === 'unknown' || seen.has(next)) continue;
      step(next, new Set([...seen, next]), [...turns, { say: state.say, event }]);
    }
  };
  step(start, new Set([start]), []);
  return found;
}

export function script(flow) {
  const blocks = paths(flow).map(({ turns, end }, i) => [
    `Call ${i + 1}`,
    ...turns.map((t) => `  Line: ${t.say}\n  You:  ${t.event}`),
    `  Line: ${end.say}\n  Ends with: ${end.end}`,
  ].join('\n'));
  return [...blocks, 'Then, at every question: stay silent once, and say something off topic once.'].join('\n\n');
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const file = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? new URL('flow-good.json', import.meta.url);
  const flow = JSON.parse(await readFile(file, 'utf8'));
  const faults = walk(flow);
  for (const f of faults) console.log(`${f.kind}: ${f.state} ${f.detail}`.trim());
  if (faults.length) process.exitCode = 1;
  else console.log(process.argv.includes('--script') ? script(flow) : 'no faults');
}
