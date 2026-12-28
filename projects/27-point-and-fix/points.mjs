// Lists every point of feedback.md as done, declined or OPEN. Exit code 1 while one is open.
// Done needs a proof: text that is in page.html and was not in before.html. Declined needs a reason.
// Run: node projects/27-point-and-fix/points.mjs [answers.json]
// Guide: README.md in this folder
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const filled = (value) => typeof value === 'string' && value.trim() !== '';

export function check(feedback, before, page, answers) {
  const [old, now] = [before, page].map((text) => text.replaceAll('\r\n', '\n'));
  return [...feedback.matchAll(/^### (\d+)\. (.+?)\s*$/gm)].map(([, id, title]) => {
    const { proof, declined } = answers?.[id] ?? {};
    const point = (state, note) => ({ id, title, state, note });
    if (filled(declined)) return point('declined', declined);
    if (!filled(proof)) return point('OPEN', 'no proof and no reason');
    const text = proof.replaceAll('\r\n', '\n');
    if (!now.includes(text)) return point('OPEN', 'proof is not in page.html');
    if (old.includes(text)) return point('OPEN', 'proof was already in before.html');
    return point('done', proof);
  });
}

if (import.meta.main) {
  const read = (path) => readFileSync(path, 'utf8');
  const here = (name) => read(join(import.meta.dirname, name));
  try {
    const answers = JSON.parse(process.argv[2] ? read(process.argv[2]) : here('answers.json'));
    const points = check(here('feedback.md'), here('before.html'), here('page.html'), answers);
    if (!points.length) throw new Error('no points found in feedback.md');
    for (const { id, title, state, note } of points) console.log(`${id}. ${state}: ${title} (${note})`);
    const open = points.filter((point) => point.state === 'OPEN').length;
    console.log(`${points.length} points, ${open} open`);
    process.exitCode = open ? 1 : 0;
  } catch (error) {
    console.error(`Cannot check: ${error.message}`);
    process.exitCode = 2;
  }
}
