// Is the skill kit here, and do the guides of the examples still name skills that exist? Reads only, installs nothing.
//
//   node core/kit.mjs        what is installed with its version, what is missing and how to get it,
//                            every line under "What to type" that no longer starts a skill (of a repo that is here),
//                            and what this folder uses although kit.json does not list it
//
// Run it on a new computer, and after every update: repos rename and drop skills.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const read = (file, fallback) => { try { return fs.readFileSync(file, 'utf8'); } catch { return fallback; } };
const same = (a, b) => path.resolve(a).toLowerCase() === path.resolve(b).toLowerCase();

// Skill folders and command files anywhere under a folder.
function found(dir, depth = 0) {
  if (depth > 5 || !fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (['node_modules', '.git'].includes(e.name)) return [];
    if (e.isDirectory()) return found(path.join(dir, e.name), depth + 1);
    return e.name === 'SKILL.md' ? [path.basename(dir)] : path.basename(dir) === 'commands' && e.name.endsWith('.md') ? [e.name.slice(0, -3)] : [];
  });
}

// What a plugin offers. It can ship more skills than it lists, in its own manifest or in the marketplace, and the rest cannot be typed.
function offered(dir, id, claudeDir) {
  const [name, market] = id.split('@'), json = (file) => JSON.parse(read(file, '{}'));
  const entry = json(path.join(claudeDir, 'plugins/marketplaces', market, '.claude-plugin/marketplace.json')).plugins?.find((p) => p.name === name);
  const listed = [json(path.join(dir, '.claude-plugin/plugin.json')).skills ?? entry?.skills ?? []].flat();
  return listed.length ? [...listed, 'commands'].flatMap((p) => found(path.join(dir, p))) : found(dir);
}

// The commands under "What to type": lines that start with a slash.
export const typed = (note) => [...(note.match(/^## What to type\r?\n([\s\S]*?)(?=^## |$(?![\s\S]))/m)?.[1] ?? '').matchAll(/^\/([\w:-]+)/gm)].map((m) => m[1]);

export function inspect({ root, claudeDir, repos, notes }) {
  const plugins = JSON.parse(read(path.join(claudeDir, 'plugins/installed_plugins.json'), '{}')).plugins ?? {};
  const on = JSON.parse(read(path.join(root, '.claude/settings.json'), '{}')).enabledPlugins ?? {};
  const names = new Map(), rows = [], missing = [], broken = [], absent = new Set();
  let foldersGone = false; // kit.json names only some folders of a repo, so one gap makes every command without a plugin name unsure
  const folder = (name) => fs.existsSync(path.join(root, '.claude/skills', name, 'SKILL.md'));
  for (const r of repos) {
    const parts = [];
    for (const id of r.plugins ?? []) {
      const hit = (plugins[id] ?? []).find((e) => e.scope === 'user' || (e.projectPath && same(e.projectPath, root)));
      if (!hit || !fs.existsSync(hit.installPath)) {
        if (on[id] !== false) { missing.push(`${r.repo}: claude plugin install ${id} --scope project`); absent.add(id.split('@')[0]); }
        continue;
      }
      parts.push(`${id.split('@')[0]} ${hit.version}${on[id] === false ? ' (off)' : ''}`);
      if (on[id] === undefined) missing.push(`${r.repo}: claude plugin enable ${id} --scope project   (not in .claude/settings.json, so no session here loads it)`);
      if (on[id] !== false) names.set(id.split('@')[0], new Set(offered(hit.installPath, id, claudeDir)));
    }
    const gone = (r.folders ?? []).filter((f) => !folder(f));
    if (gone.length) { missing.push(`${r.repo}: ${r.install}   (missing: ${gone.join(', ')})`); foldersGone = true; }
    else if (r.folders) parts.push(`${r.version ? read(path.join(root, r.version), '?').trim() : `${r.folders.length} folders`}`);
    rows.push([r.repo, parts.join(', ') || 'missing']);
  }
  // The other way round: used here, but forgotten in kit.json. Nobody would notice when it goes.
  const lock = JSON.parse(read(path.join(root, 'skills-lock.json'), '{}')).skills ?? {}, listed = new Set(repos.flatMap((r) => [...(r.plugins ?? []), ...(r.folders ?? [])]));
  const unlisted = [...Object.keys(on), ...Object.keys(lock)].filter((n) => !listed.has(n)).map((n) => (lock[n] ? `${n} (${lock[n].source})` : n));
  let commands = 0, waiting = 0;
  for (const { file, text } of notes) for (const name of typed(text)) {
    commands += 1;
    const [plugin, skill] = name.split(':');
    if (skill ? names.get(plugin)?.has(skill) : folder(plugin)) continue;
    if (skill ? absent.has(plugin) : foldersGone) waiting += 1; else broken.push(`${file}: /${name}`);
  }
  return { rows, missing, broken, unlisted, commands, waiting };
}

if (process.argv[1] && import.meta.filename === path.resolve(process.argv[1])) {
  const root = path.join(import.meta.dirname, '..');
  const notes = fs.readdirSync(path.join(root, 'projects')).map((d) => ({ file: `projects/${d}/README.md` })).map((n) => ({ ...n, text: read(path.join(root, n.file), '') })).filter((n) => /^## What to type/m.test(n.text));
  const { rows, missing, broken, unlisted, commands, waiting } = inspect({ root, claudeDir: process.env.CLAUDE_CONFIG_DIR ?? path.join(os.homedir(), '.claude'), repos: JSON.parse(read(path.join(import.meta.dirname, 'kit.json'))).repos, notes });
  console.log(rows.map(([a, b]) => `${a.padEnd(36)} ${b}`).join('\n'));
  if (missing.length) console.log(`\nMissing. Open this folder in Claude Code and accept the plugins it offers, or run:\n${missing.map((m) => `  ${m}`).join('\n')}`);
  if (unlisted.length) console.log(`\nUsed in this folder, but not listed in core/kit.json: ${unlisted.join(', ')}`);
  console.log(`\n${commands} combo commands checked in ${notes.length} guides, ${waiting ? `${waiting} wait for what is missing, ` : ''}${broken.length} no longer start a skill${broken.length ? `:\n${broken.map((b) => `  ${b}`).join('\n')}` : ''}`);
  if (missing.length || broken.length || unlisted.length || !commands) process.exitCode = 1;
}
