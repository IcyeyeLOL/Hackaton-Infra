// Reads a spec in Markdown and lists, with line numbers, four faults: open questions,
// acceptance criteria without a check, unexplained short forms and long sentences.
// Run: node projects/25-plain-spec/spec-check.mjs [file ...]
// Guide: README.md in this folder
import { readFileSync } from 'node:fs';
import path from 'node:path';

const CRITERION = /^\s*(?:#+|[-*]|\d+\.)\s+\**(AC-\d{3})\b/;
const VERIFICATION = /^\s*(?:[-*]\s+)?Verification\s*:(?!\s*(?:tbd|todo|none|-)?\s*$)/i;
const MARKER = /^\s*(?:#+|[-*]|\d+\.|>)\s+/;

// A block is one heading, list item, table row or paragraph, with the line number of each part.
function blocks(lines) {
  const found = [];
  let open = null;
  let fenced = false;
  lines.forEach((raw, i) => {
    if (/^\s*```/.test(raw)) { fenced = !fenced; open = null; return; }
    if (fenced || !raw.trim()) { open = null; return; }
    const alone = /^\s*(#|\|)/.test(raw);
    if (!open || alone || MARKER.test(raw)) found.push((open = []));
    open.push({ line: i + 1, text: raw.replace(MARKER, '').trim() });
    if (alone) open = null;
  });
  return found;
}

// shortcut: a sentence ends at . ! or ? before a space, so "e.g. this" counts as two.
function sentences(block) {
  const text = block.map((part) => part.text).join(' ');
  let from = 0;
  return text.split(/(?<=[.!?]["')*]*)\s+/).map((sentence) => {
    const at = text.indexOf(sentence, from);
    from = at + sentence.length;
    let end = -1;
    const part = block.find((p) => (end += p.text.length + 1) > at);
    return { line: part.line, sentence };
  });
}

export function check(source) {
  const lines = source.split(/\r?\n/);
  const faults = new Map();
  // One entry per line and kind, with the first thing found there.
  const add = (line, kind, what) => {
    const key = `${line} ${kind} ${kind === 'unexplained' ? what : ''}`;
    if (!faults.has(key)) faults.set(key, { line, kind, what });
  };
  const seen = new Set();

  for (const { line, sentence } of blocks(lines).flatMap(sentences)) {
    const plain = sentence.replace(/`[^`]*`|https?:\/\/\S+/g, 'x');
    if (/\?["')*]*$|\b(TBD|TODO)\b|\b(not decided|undecided)\b/i.test(plain)) add(line, 'open', sentence);
    const words = plain.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;
    if (words > 25) add(line, 'long', `${words} words: ${sentence}`);
    for (const [, form] of plain.matchAll(/\b([A-Z]{2,})s?\b/g)) {
      if (seen.has(form) || form === 'TBD' || form === 'TODO') continue;
      seen.add(form);
      // Explained means "long name (SF)" or "SF (long name)".
      if (!new RegExp(`\\(${form}s?\\)|\\b${form}s? \\(`).test(plain)) add(line, 'unexplained', form);
    }
  }

  lines.forEach((raw, i) => {
    const id = raw.match(CRITERION)?.[1];
    if (!id) return;
    const rest = lines.slice(i + 1);
    const end = rest.findIndex((next) => CRITERION.test(next) || /^#/.test(next));
    if (!rest.slice(0, end < 0 ? rest.length : end).some((next) => VERIFICATION.test(next.replaceAll('**', '')))) add(i + 1, 'no check', id);
  });

  return [...faults.values()].sort((a, b) => a.line - b.line);
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const given = process.argv.slice(2);
  const files = given.length ? given : ['first-draft.md', 'spec.md'].map((name) => path.join(import.meta.dirname, name));
  for (const file of files) {
    const name = path.basename(file);
    try {
      const faults = check(readFileSync(file, 'utf8'));
      console.log(`${name}: ${faults.length} fault(s)`);
      for (const f of faults) console.log(`  line ${f.line}: ${f.kind}: ${f.what}`);
      if (faults.length) process.exitCode ||= 1;
    } catch (error) {
      console.error(`${name}: cannot read (${error.code ?? error.message})`);
      process.exitCode = 2;
    }
  }
}
