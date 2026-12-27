// Combo 16: which tasks can run at the same time, and which would edit the same files.
// Run: node projects/16-lane-planner/lanes.mjs [tasks.json]
// Guide: README.md in this folder
import { readFileSync } from 'node:fs';
import path from 'node:path';

// Files that keep one shared writer whatever you do. Everything else should be split.
const ONE_WRITER = ['package.json', 'package-lock.json'];

const normalise = p => p.replaceAll('\\', '/').replace(/^\.\//, '').replace(/\/+$/, '');
// Lower case because Windows treats App.ts and app.ts as one file.
const covers = (a, b) => (b.toLowerCase() + '/').startsWith(a.toLowerCase() + '/');

function shared(a, b) {
  const hits = a.files.map(normalise).flatMap(x => b.files.map(normalise)
    .flatMap(y => covers(x, y) ? [y] : covers(y, x) ? [x] : []));
  return [...new Set(hits)];
}

export function plan(tasks) {
  const byId = new Map(tasks.map(t => [t.id, t]));
  if (byId.size !== tasks.length) throw new Error('Two tasks have the same id.');
  for (const t of tasks) for (const need of t.needs)
    if (!byId.has(need)) throw new Error(`${t.id} needs ${need}, which is not a task.`);
  const after = (a, b) => a.needs.some(n => n === b.id || after(byId.get(n), b));

  const waves = [], done = new Set();
  while (done.size < tasks.length) {
    const wave = [];
    for (const t of tasks) {
      if (done.has(t.id) || !t.needs.every(n => done.has(n))) continue;
      if (wave.every(w => w.owner !== t.owner && !shared(w, t).length)) wave.push(t);
    }
    if (!wave.length) throw new Error('The needs form a cycle.');
    wave.forEach(t => done.add(t.id));
    waves.push(wave.map(t => t.id));
  }

  // Cycles are rejected above, so the recursive walk in after() is safe here.
  const overlaps = tasks.flatMap((a, i) => tasks.slice(i + 1).flatMap(b => shared(a, b).map(file => {
    const ordered = after(a, b) || after(b, a);
    const oneWriter = ONE_WRITER.includes(path.posix.basename(file));
    return { tasks: [a.id, b.id], path: file, ordered, advice: ordered || oneWriter ? 'run one after another' : 'split the file first' };
  })));
  return { waves, overlaps };
}

export function report(tasks) {
  const { waves, overlaps } = plan(tasks);
  const line = id => {
    const t = tasks.find(x => x.id === id);
    return `  ${id} (${t.owner}), edits only ${t.files.map(normalise).join(', ')}`;
  };
  return [
    ...waves.flatMap((wave, i) => [`Wave ${i + 1}: start together`, ...wave.map(line)]),
    overlaps.length ? 'Overlaps:' : 'No overlaps.',
    ...overlaps.map(o => `  ${o.tasks.join(' and ')} share ${o.path}: ${o.advice}${o.ordered ? ' (needs already orders them)' : ''}`),
  ].join('\n');
}

if (process.argv[1] === import.meta.filename) {
  console.log(report(JSON.parse(readFileSync(process.argv[2] ?? path.join(import.meta.dirname, 'tasks.json'), 'utf8'))));
}
