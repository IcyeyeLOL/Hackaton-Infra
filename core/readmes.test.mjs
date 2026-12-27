import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { outdated, toGitHub } from './readmes.mjs';

const root = path.join(import.meta.dirname, '..'), read = (file) => fs.readFileSync(path.join(root, file), 'utf8').replaceAll('\r\n', '\n');
const examples = fs.readdirSync(path.join(root, 'projects')).filter((d) => /^\d\d-/.test(d));
const guides = ['README.md', 'AGENTS.md', 'example-vault/README.md', 'projects/README.md', 'projects/animations/README.md', ...examples.map((d) => `projects/${d}/README.md`)];

test('Obsidian Markdown becomes GitHub Markdown, and links to private notes become plain words', () => {
  const link = (note) => ({ 'Combo-20-Gate': '../20-gate' })[note];
  const note = '---\r\ntitle: X\r\n---\r\n\r\n# X\r\n\r\nSee [[Wiki/A/Combo-20-Gate|the gate]], [[Combo-20-Gate]] and [[Wiki/A/Private-Note|my notes]].\r\n\r\n| [[A/Combo-20-Gate\\|gate]] | obra/superpowers | and/or |\r\n\r\n## Related\r\n[[Secret]]\r\n';
  assert.equal(toGitHub(note, { link, repos: ['obra/superpowers'] }), '# X\n\nSee [the gate](../20-gate), [Combo-20-Gate](../20-gate) and my notes.\n\n| [gate](../20-gate) | [obra/superpowers](https://github.com/obra/superpowers) | and/or |');
});

test('each example gets the text of its note, and a changed note is noticed', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'readmes-')), put = (file, text) => { fs.mkdirSync(path.dirname(path.join(tmp, file)), { recursive: true }); fs.writeFileSync(path.join(tmp, file), text); };
  try {
    const home = path.join(tmp, 'vault'), code = path.join(tmp, 'code');
    put('code/projects/01-first/a.mjs', ''); put('code/projects/02-second/preview.png', ''); put('code/example-vault/Wiki/Hackathons/Events/x', ''); put('code/core/kit.json', '{"repos":[]}');
    assert.deepEqual(outdated(home, code), []); // no notes about examples, nothing to copy
    put('vault/Skill-Combos/Combo-01-First.md', '---\ntitle: a\n---\n# Combo 01: First\n\nWhat it is.\n\n**Pattern:** Relay. **Code:** `X/projects/01-first`. **Check:** `test`\n\n## Related\n[[X]]\n');
    put('vault/Skill-Combos/Combo-02-Second.md', '# Combo 02: Second\n\nIn projects/02-second.\n');
    put('vault/Hackathon-Skill-Combo-Map.md', '# Map\n\nIntro (01).\n\n| Event | Start with |\n|---|---|\n| new | 02, then 01 |\n\n| # | Build | Tests |\n|---|---|---|\n| 01 | [[Combo-01-First\\|First]] | 02 |\n');
    put('vault/Events/Event-Template.md', 'template\r\n');
    const old = outdated(home, code), text = (file) => old.find((o) => o.file === file).text;
    assert.deepEqual(old.map((o) => o.file), ['projects/01-first/README.md', 'projects/02-second/README.md', 'projects/README.md', 'example-vault/Wiki/Hackathons/Events/Event-Template.md']);
    assert.match(text('projects/01-first/README.md'), /^<!-- .*events\.mjs readmes -->\n\n# 01 First\n\nWhat it is\.\n\n\*\*Pattern:\*\* \[Relay\]\(\.\.\/README\.md#[\w-]+\)\. \*\*Check:\*\* `test`\n\n\[All examples\]\(\.\.\/README\.md\)\n$/);
    assert.match(text('projects/02-second/README.md'), /# 02 Second\n\n!\[[^\]]+\]\(preview\.png\)\n\nIn projects/);
    assert.match(text('projects/README.md'), /# 2 examples\n\nIntro \(\[01\]\(01-first\)\)\.\n\n<p>\n  <a href="02-second"><img src="02-second\/preview\.png"[^\n]+\n<\/p>\n\n\| Event/);
    assert.match(text('projects/README.md'), /\| new \| \[02\]\(02-second\), then \[01\]\(01-first\) \|/);
    assert.match(text('projects/README.md'), /\| 01 \| \[First\]\(01-first\) \| 02 \|/);
    assert.match(text('projects/README.md'), /\n\n\[Front page\]\(\.\.\/README\.md\)\n$/);
    for (const o of old) put(`code/${o.file}`, o.text.replaceAll('\n', '\r\n'));
    assert.deepEqual(outdated(home, code), []); // Windows line ends are not a change
    put('vault/Skill-Combos/Combo-01-First.md', '# Combo 01: First\n\nprojects/01-first is better now.\n');
    assert.deepEqual(outdated(home, code).map((o) => o.file), ['projects/01-first/README.md']);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});

// GitHub makes the address of a heading like this.
const anchor = (heading) => heading.replace(/`|\*\*/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-');

test('every link and picture in the guides leads somewhere', () => {
  const bad = guides.flatMap((file) => {
    const text = read(file).replace(/^```[\s\S]*?^```/gm, '').replace(/`[^`\n]*`/g, '');
    return [...text.matchAll(/\]\(([^)\s]+)\)|\b(?:href|src)="([^"]+)"/g)].map((m) => m[1] ?? m[2]).filter((to) => !/^https?:/.test(to)).filter((to) => {
      const [where, part] = to.split('#'), target = where ? path.join(root, path.dirname(file), where) : path.join(root, file);
      if (!fs.existsSync(target)) return true;
      if (!part) return false;
      const page = fs.statSync(target).isDirectory() ? path.join(target, 'README.md') : target;
      return ![...fs.readFileSync(page, 'utf8').matchAll(/^#+ (.+)$/gm)].some((h) => anchor(h[1]) === part);
    }).map((to) => `${file}: ${to}`);
  });
  assert.deepEqual(bad, []);
});

// A block marked "console" is a promise: this command prints this. Dates may differ, and a line with only ... stands for any lines.
test('what the guides show is what the tools print', async () => {
  const same = (text) => text.replaceAll('\r\n', '\n').replaceAll('\u202f', ' ').replace(/\b[A-Z][a-z]{2} \d{1,2}, \d{4}\b|\b\d{4}-\d{2}-\d{2}\b/g, 'DATE').replace(/[ \t]+$/gm, '').trimEnd();
  const env = { ...process.env, TZ: 'America/New_York', KUNLE_VAULT: path.join(root, 'example-vault') };
  const shown = guides.flatMap((file) => [...read(file).matchAll(/^```console\n([\s\S]*?)^```/gm)].flatMap((m) => m[1].split(/^(?=\$ )/m)).map((part) => ({ file, command: part.split('\n')[0].slice(2), wanted: same(part.slice(part.indexOf('\n') + 1)) })));
  assert.ok(shown.length >= 10, `only ${shown.length} commands found`);
  await Promise.all(shown.map(async ({ file, command, wanted }) => {
    const [program, ...args] = command.match(/"[^"]*"|\S+/g).map((a) => a.replaceAll('"', ''));
    assert.equal(program, 'node', `${file}: ${command}`);
    const child = spawn(process.execPath, args, { cwd: root, env }), out = [];
    for (const stream of [child.stdout, child.stderr]) stream.setEncoding('utf8').on('data', (d) => out.push(d));
    await new Promise((done) => child.on('close', done));
    const pattern = wanted.split(/^\.\.\.$/m).map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('[\\s\\S]*');
    assert.match(same(out.join('')), new RegExp(`^${pattern}$`), `${file}: ${command}`);
  }));
});
