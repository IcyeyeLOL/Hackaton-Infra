// Lessons loop: record a lesson, and promote a tag to one rule the second time it shows up.
// Run: node lessons.mjs add --tag webhook --text "..."   |   node lessons.mjs review
// Guide: README.md in this folder
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

const STORE = 'lessons.jsonl';
const RULES = 'RULES.md';
const read = (file) => (existsSync(file) ? readFileSync(file, 'utf8') : '');
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();

function add(tag, text) {
  const lesson = { ts: new Date().toISOString(), tag: flat(tag).toLowerCase(), text: flat(text) };
  if (!lesson.tag || !lesson.text) throw new Error('refused: --tag and --text are both needed');
  appendFileSync(STORE, `${JSON.stringify(lesson)}\n`);
}

// shortcut: keyword guess, add an explicit --kind flag if it guesses wrong often.
function suggest(texts) {
  const all = texts.join(' ');
  if (/\b(commit|push|install|deploy|delete)/i.test(all)) return 'hook';
  if (/\b(prefer|readable|clear|naming|tone|wording)/i.test(all)) return 'judgement';
  return 'test';
}

function review() {
  const lessons = read(STORE).split('\n').filter(Boolean).map((line) => JSON.parse(line));
  for (const [tag, group] of Map.groupBy(lessons, (l) => l.tag)) {
    console.log(`${tag} (${group.length})`);
    for (const l of group) console.log(`  ${l.text}`);
    const rules = read(RULES);
    const promoted = rules.split('\n').some((line) => line.startsWith(`- [${tag}] `));
    if (group.length < 2 || promoted) continue;
    const gap = rules && !rules.endsWith('\n') ? '\n' : '';
    const kind = suggest(group.map((l) => l.text));
    const latest = group.at(-1).text;
    // A judgement call cannot be checked: make the line louder and show the earlier failure.
    const line = kind === 'judgement'
      ? `IMPORTANT: ${latest} (seen twice, needs judgement; earlier case: ${group[0].text})`
      : `${latest} (seen twice: make this a ${kind})`;
    appendFileSync(RULES, `${gap}- [${tag}] ${line}\n`);
    console.log(kind === 'judgement'
      ? `promoted: ${tag}. No check fits, so the rule stays in words.`
      : `promoted: ${tag}. Write a ${kind}, then delete the sentence and keep only a pointer to it.`);
  }
}

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { tag: { type: 'string' }, text: { type: 'string' } },
});
try {
  if (positionals[0] === 'add') add(values.tag, values.text);
  else if (positionals[0] === 'review') review();
  else throw new Error('use: node lessons.mjs add|review');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
