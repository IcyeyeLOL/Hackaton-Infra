import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { inspect, typed } from './kit.mjs';

const note = '# Combo\n\n## What to type\n\nEach line:\n\n```text\n/tools:plan <x>\n/tools:gone now\n/loose check a/b\n/off:one\n```\n\n`node x.mjs` runs it.\n\n## Fits when\n\n/not-this\n';

test('typed reads only the commands under What to type, also when it is the last section', () => {
  assert.deepEqual(typed(note), ['tools:plan', 'tools:gone', 'loose', 'off:one']);
  assert.deepEqual(typed('## What to type\n/last one\n'), ['last']);
  assert.deepEqual(typed('no such section'), []);
});

test('a plugin offers only what its manifest or its marketplace lists', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kit-')), root = path.join(tmp, 'work'), claudeDir = path.join(tmp, 'claude'), put = (file, text) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text); };
  try {
    const at = (name) => path.join(claudeDir, 'cache', name), entry = (name) => [{ scope: 'project', projectPath: root, version: '1', installPath: at(name) }];
    for (const name of ['listed', 'market', 'folder']) for (const skill of ['in', 'out']) put(path.join(at(name), 'skills/x', skill, 'SKILL.md'), '');
    put(path.join(at('listed'), '.claude-plugin/plugin.json'), JSON.stringify({ skills: ['./skills/x/in'] }));
    put(path.join(at('folder'), '.claude-plugin/plugin.json'), JSON.stringify({ skills: ['./skills/'] }));
    put(path.join(claudeDir, 'plugins/marketplaces/m/.claude-plugin/marketplace.json'), JSON.stringify({ plugins: [{ name: 'market', skills: ['./skills/x/in'] }] }));
    put(path.join(claudeDir, 'plugins/installed_plugins.json'), JSON.stringify({ plugins: Object.fromEntries(['listed', 'market', 'folder'].map((n) => [`${n}@m`, entry(n)])) }));
    const text = '## What to type\n' + ['listed', 'market', 'folder'].flatMap((n) => [`/${n}:in`, `/${n}:out`]).join('\n');
    const got = inspect({ root, claudeDir, repos: ['listed', 'market', 'folder'].map((n) => ({ repo: n, plugins: [`${n}@m`] })), notes: [{ file: 'N.md', text }] });
    assert.deepEqual(got.broken, ['N.md: /listed:out', 'N.md: /market:out']);
    // Installed, but settings.json is lost: that has to be said, a new session would load nothing.
    assert.equal(got.missing.length, 3);
    assert.match(got.missing[0], /enable listed@m --scope project +\(not in \.claude\/settings\.json/);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});

test('inspect reports versions, missing parts, and commands whose skill is gone or switched off', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kit-')), root = path.join(tmp, 'work'), claudeDir = path.join(tmp, 'claude'), put = (file, text) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text); };
  try {
    const cache = (name) => path.join(claudeDir, 'cache', name);
    put(path.join(cache('tools'), 'skills/deep/plan/SKILL.md'), ''); put(path.join(cache('off'), 'commands/one.md'), '');
    put(path.join(root, '.claude/skills/loose/SKILL.md'), '');
    put(path.join(root, '.claude/settings.json'), JSON.stringify({ enabledPlugins: { 'tools@m': true, 'off@m': false, 'extra@m': true } }));
    put(path.join(root, 'skills-lock.json'), JSON.stringify({ skills: { loose: { source: 'a/loose' }, stray: { source: 'b/stray' } } }));
    const here = { scope: 'project', projectPath: root.toUpperCase(), version: '2.0' };
    put(path.join(claudeDir, 'plugins/installed_plugins.json'), JSON.stringify({ plugins: { 'tools@m': [{ ...here, projectPath: 'C:/elsewhere', version: '1.0', installPath: cache('tools') }, { ...here, installPath: cache('tools') }], 'off@m': [{ ...here, installPath: cache('off') }] } }));
    const repos = [{ repo: 'a/tools', plugins: ['tools@m'] }, { repo: 'a/off', plugins: ['off@m'] }, { repo: 'a/loose', folders: ['loose'], install: 'get loose' }, { repo: 'a/absent', plugins: ['absent@m'], folders: ['nope'], install: 'get nope' }];
    const got = inspect({ root, claudeDir, repos, notes: [{ file: 'Combo.md', text: note }] });
    assert.deepEqual(got.rows, [['a/tools', 'tools 2.0'], ['a/off', 'off 2.0 (off)'], ['a/loose', '1 folders'], ['a/absent', 'missing']]);
    assert.deepEqual(got.broken, ['Combo.md: /tools:gone', 'Combo.md: /off:one']);
    assert.equal(got.commands, 4);
    assert.match(got.missing.join('\n'), /absent@m --scope project\n.*get nope   \(missing: nope\)/);
    // In use in this folder, but forgotten in kit.json: nobody would notice when it goes.
    assert.deepEqual(got.unlisted, ['extra@m', 'stray (b/stray)']);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});

test('on a new computer the list says once what is missing, and a plugin that is switched off is not', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kit-')), root = path.join(tmp, 'work');
  try {
    fs.mkdirSync(path.join(root, '.claude'), { recursive: true });
    fs.writeFileSync(path.join(root, '.claude/settings.json'), JSON.stringify({ enabledPlugins: { 'tools@m': true, 'off@m': false } }));
    const repos = [{ repo: 'a/tools', plugins: ['tools@m', 'off@m'] }, { repo: 'a/loose', folders: ['loose'], install: 'get loose' }];
    const got = inspect({ root, claudeDir: path.join(tmp, 'claude'), repos, notes: [{ file: 'Combo.md', text: note.replace('/loose', '/loose-part') }] });
    assert.deepEqual(got.missing, ['a/tools: claude plugin install tools@m --scope project', 'a/loose: get loose   (missing: loose)']);
    // The three commands of tools and loose cannot be judged yet. The one of the plugin that is off can: it will never start.
    assert.equal(got.waiting, 3);
    assert.deepEqual(got.broken, ['Combo.md: /off:one']);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});

test('bash can read the script that installs gstack', (t) => {
  const { error, stderr } = spawnSync('bash', ['-n', 'gstack.sh'], { cwd: import.meta.dirname, encoding: 'utf8' });
  if (error) return t.skip('no bash on this computer');
  assert.doesNotMatch(stderr, /syntax error/);
});
