// Handoff pack: one handoff file, at most 60 lines, for the next agent or the next morning.
// Run: node pack.mjs [folder] [--focus "next session's job"] [--out file]
// Reads git, shortcut: comments and state.json. Writes HANDOFF-<folder>.md next to the folder: outside its
// repository, so it is never published by accident, and not in a temp folder that gets cleared.
// Then prints whether now is a good moment to /compact.
// Guide: README.md in this folder
import { execFile } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs, promisify } from 'node:util';

const { values, positionals } = parseArgs({ allowPositionals: true, options: { out: { type: 'string' }, focus: { type: 'string' } } });
const root = path.resolve(positionals[0] ?? '.');
const out = path.resolve(values.out ?? path.join(path.dirname(root), `HANDOFF-${path.basename(root)}.md`));
const leftOut = [];

const git = (...args) => promisify(execFile)('git', ['-C', root, '-c', 'core.quotepath=false', ...args])
  .then((r) => r.stdout.split('\n').filter(Boolean), () => null);

function section(title, key, items, max) {
  if (items.length > max) leftOut.push(`${key} ${items.length - max}`);
  return [`## ${title}`, ...items.slice(0, max).map((s) => `- ${s}`), ...(items.length ? [] : ['- none'])];
}

function shortcuts(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) return ['.git', 'node_modules'].includes(entry.name) ? [] : shortcuts(file);
    // Test files quote shortcut comments as fixtures, so they are not scanned.
    if (!entry.isFile() || file === out || /\.test\./.test(entry.name) || statSync(file).size > 200_000) return [];
    return readFileSync(file, 'utf8').split('\n').flatMap((line, i) => {
      const hit = line.match(/(?:\/\/|#|\/\*|<!--)\s*shortcut:\s*(.*)/);
      return hit ? [`${path.relative(root, file).replaceAll('\\', '/')}:${i + 1} ${hit[1].trim()}`] : [];
    });
  });
}

// shortcut: pattern matching misses people's names and unknown key formats, read the file before sharing it.
const redact = (line) => line
  .replace(/\b(sk-[\w-]{16,}|gh[pousr]_\w{20,}|AKIA[0-9A-Z]{16})/g, '[redacted]')
  .replace(/((?:password|passwd|secret|token|api[_-]?key)\s*[=:]\s*)\S+/gi, '$1[redacted]')
  .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '[redacted]')
  .replace(/\+\d[\d ().-]{7,}\d|\b\d{3}[-. ]\d{3}[-. ]\d{4}\b/g, '[redacted]');

const stateFile = path.join(root, 'state.json');
const state = existsSync(stateFile) ? JSON.parse(readFileSync(stateFile, 'utf8')) : {};
const inRepo = await git('rev-parse', '--is-inside-work-tree');
const changed = ((inRepo && await git('status', '--porcelain', '--untracked-files=all')) || [])
  .filter((line) => path.join(root, line.slice(3)) !== out);
const repo = inRepo
  ? [
      `Branch: ${(await git('branch', '--show-current'))?.[0] ?? '(detached)'}`,
      ...section('Last commits', 'commits', (await git('log', '-5', '--format=%h %s')) ?? [], 5),
      ...section('Changed files', 'changed', changed, 10),
    ]
  : ['Not a git repository: no branch, commits or changed files.'];

const lines = [
  `# Handoff, ${new Date().toISOString().slice(0, 16)}Z`,
  'True when written, may have moved on. Check files, branch, PRs and issues before acting.',
  `Folder: ${root}`,
  `Next session: ${values.focus ?? 'not stated'}`,
  `Goal: ${state.goal ?? 'not recorded'}`,
  ...section('Done', 'done', state.done ?? [], 6),
  ...section('Next', 'next', (state.next ?? []).map((s) => `Open. ${s}`), 6),
  ...section('Blocked', 'blocked', state.blocked ?? [], 4),
  ...repo,
  ...section('Shortcuts in code', 'shortcuts', shortcuts(root), 8),
  '## Suggested skills',
  '- Call the Skill tool for superpowers:verification-before-completion before repeating any claim from Done',
];
if (leftOut.length) lines.push(`Left out: ${leftOut.join(', ')}`);

const clean = lines.map((line) => redact(line.replace(/\s+/g, ' ')).slice(0, 160));
writeFileSync(out, `${clean.join('\n')}\n`);
console.log(`wrote ${out} (${clean.length} lines)`);

// Compact at a boundary, not mid-step, and only once the next step is written down.
const next = values.focus ?? state.next?.[0];
const advice = changed.length ? `Compact: no, ${changed.length} changed file(s), finish and commit the step first.`
  : next ? `Compact: yes, run /compact Focus on ${next}`
  : 'Compact: not yet, write the next step in state.json or pass --focus first.';
console.log(redact(advice.replace(/\s+/g, ' ')));
