// AI process log: one evidence-backed row per decision, and AI_PROCESS.md for judges.
// Run: node log.mjs add --what .. --why .. --tool .. --evidence .. --goal .. --check .. [--result ..] [--phase ..] [--log file.tsv]
//      node log.mjs report [--log file.tsv]   (writes AI_PROCESS.md next to the log)
// Guide: README.md in this folder
import { appendFileSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';

// The show-me-your-work columns in their order, plus tool, goal and check at the end.
const COLUMNS = ['ts', 'phase', 'decision', 'why', 'evidence', 'result', 'tool', 'goal', 'check'];
const FLAGS = ['what', 'why', 'tool', 'evidence', 'result', 'phase', 'log', 'goal', 'check'];

// One line per cell, and no cell a spreadsheet would run as a formula.
const cell = (value = '') => {
  const flat = value.replace(/[\t\r\n]/g, ' ').trim();
  return /^[=+\-@]/.test(flat) ? `'${flat}` : flat;
};

function add(o, log) {
  const missing = ['what', 'why', 'tool', 'evidence', 'goal', 'check'].filter((k) => !cell(o[k]));
  if (missing.length) throw new Error(`refused, missing: ${missing.join(', ')}`);
  const row = {
    ...o, ts: new Date().toISOString(), phase: o.phase ?? 'build', decision: o.what, result: o.result ?? 'open',
  };
  // Append only, the header too: earlier rows are never rewritten.
  if (!statSync(log, { throwIfNoEntry: false })?.size) appendFileSync(log, `${COLUMNS.join('\t')}\n`);
  appendFileSync(log, `${COLUMNS.map((k) => cell(row[k])).join('\t')}\n`);
}

function report(log) {
  const rows = readFileSync(log, 'utf8').split(/\r?\n/).slice(1).filter(Boolean)
    .map((line) => Object.fromEntries(line.split('\t').map((v, i) => [COLUMNS[i], v])))
    .filter((r) => r.phase !== 'start'); // marks where another run took over, not a decision
  const thrown = rows.filter((r) => /^(reverted|dropped)/i.test(r.result));
  const open = rows.filter((r) => /^(open|inconclusive)/i.test(r.result));
  const checked = rows.filter((r) => !thrown.includes(r) && !open.includes(r));
  const tools = Map.groupBy(rows, (r) => r.tool);
  const md = (s) => s.replaceAll('|', '\\|');
  const list = (items) => items.map((r) => `- ${r.decision}: ${r.check} (${r.result}; ${r.evidence})`).join('\n') || '- none';
  writeFileSync(path.join(path.dirname(log), 'AI_PROCESS.md'), `# How AI tools built this

${rows.length} decisions, ${checked.length} checked, ${thrown.length} thrown away, ${open.length} open.

## Which tool did what
${[...tools].map(([tool, r]) => `- ${tool}: ${r.length}`).join('\n')}

## Decisions
| When | Decision | Goal | Why | Tool | Evidence | Check | Result |
|---|---|---|---|---|---|---|---|
${rows.map((r) => `| ${[r.ts.slice(0, 16), r.decision, r.goal, r.why, r.tool, r.evidence, r.check, r.result].map(md).join(' | ')} |`).join('\n')}

## What was checked
${list(checked)}

## What was thrown away
${list(thrown)}
`);
}

try {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: Object.fromEntries(FLAGS.map((k) => [k, { type: 'string' }])),
  });
  const log = values.log ?? 'decisions.tsv';
  if (positionals[0] === 'add') add(values, log);
  else if (positionals[0] === 'report') report(log);
  else throw new Error('use: node log.mjs add|report');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
