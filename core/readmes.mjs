// Makes the guides GitHub shows out of the notes in the vault. A note is the original, its guide is a copy:
// change the note, then run   node core/events.mjs readmes
// "check" says when a guide is older than its note. In a vault without combo notes there is nothing to copy, and the guides stay as they are.
import fs from 'node:fs';
import path from 'node:path';

const read = (file) => (fs.existsSync(file) ? fs.readFileSync(file, 'utf8').replaceAll('\r\n', '\n') : undefined);
const COPY = '<!-- Copied from a note. Change the note, then run: node core/events.mjs readmes -->\n\n';

// Obsidian Markdown the way GitHub reads it. "link" gives the address of a note that is published here, a link to any other note becomes plain words.
// What stands between <!-- vault --> and <!-- /vault --> is about one computer or one person and stays in the vault.
export function toGitHub(note, { link = () => undefined, repos = [] } = {}) {
  return note.replaceAll('\r\n', '\n').replace(/^---\n[\s\S]*?\n---\n/, '').replace(/\s*<!-- vault -->[\s\S]*?<!-- \/vault -->/g, '').replace(/\n## Related\n[\s\S]*$/, '').trim()
    .replace(/\[\[([^\]|\\]+)(?:\\?\|([^\]]*))?\]\]/g, (_, target, words) => {
      const name = target.split('/').pop(), to = link(name);
      return to ? `[${words ?? name}](${to})` : words ?? name;
    })
    .replace(/(?<=\| )[\w-]+\/[\w-]+(?= \|)/g, (r) => (repos.includes(r) ? `[${r}](https://github.com/${r})` : r));
}

// Every guide that does not say what its note says, with the text it should have.
export function outdated(home, root) {
  const dir = path.join(home, 'Skill-Combos'), here = (...parts) => path.join(root, 'projects', ...parts);
  if (!fs.existsSync(dir)) return [];
  const repos = JSON.parse(read(path.join(root, 'core/kit.json'))).repos.flatMap((r) => [r.repo, r.source ?? r.repo]);
  const combos = fs.readdirSync(dir).filter((f) => f.endsWith('.md')).sort().map((f) => {
    const text = read(path.join(dir, f)), folder = text.match(/\bprojects\/(\d\d-[\w-]+)/)?.[1];
    return { note: f.slice(0, -3), text, folder, title: text.match(/^# Combo \d\d: (.+)$/m)?.[1], picture: folder && fs.existsSync(here(folder, 'preview.png')) };
  }).filter((c) => c.folder && fs.existsSync(here(c.folder)));
  const link = (up) => (note) => { const c = combos.find((x) => x.note === note); return c && up + c.folder; };

  const guide = (c) => `${COPY}${toGitHub(c.text, { link: link('../'), repos })
    .replace(/^# Combo (\d\d): (.+)$/m, `# $1 $2${c.picture ? `\n\n![Screenshot: ${c.title}](preview.png)` : ''}`)
    .replace(/^\*\*Pattern:\*\* ([^.\n]+)\. \*\*Code:\*\* `[^`]*`\./m, '**Pattern:** [$1](../README.md#eight-ways-skills-combine).')}\n\n[All examples](../README.md)\n`;

  // In the overview a number such as 07 leads to that example: in a table, and in brackets inside a sentence. The big list has links of its own.
  const number = (n) => { const c = combos.find((x) => x.folder.startsWith(`${n}-`)); return c ? `[${n}](${c.folder})` : n; };
  let head;
  const linked = (line) => {
    if (!line.startsWith('|')) { head = undefined; return line.replace(/\(\d\d(?:, \d\d)*\)/g, (s) => s.replace(/\d\d/g, number)); }
    head ??= line;
    return /\bTests\b/.test(head) ? line : line.replace(/(?<![\w-])\d\d(?![\w-])/g, number);
  };
  const pictures = combos.filter((c) => c.picture).map((c) => `  <a href="${c.folder}"><img src="${c.folder}/preview.png" width="49%" alt="${c.title}"></a>\n`).join('');
  const overview = () => `${COPY}${toGitHub(read(path.join(home, 'Hackathon-Skill-Combo-Map.md')), { link: link('') }).split('\n').map(linked).join('\n')
    .replace(/^# .+\n\n.+\n/, (top) => `${top.replace(/^# .+/, `# ${combos.length} examples`)}${pictures && `\n<p>\n${pictures}</p>\n`}`)}\n\n[Front page](../README.md)\n`;

  return [...combos.map((c) => [`projects/${c.folder}/README.md`, guide(c)]), ['projects/README.md', overview()],
    ['example-vault/Wiki/Hackathons/Events/Event-Template.md', read(path.join(home, 'Events/Event-Template.md'))]]
    .map(([file, text]) => ({ file, text })).filter(({ file, text }) => read(path.join(root, file)) !== text);
}
