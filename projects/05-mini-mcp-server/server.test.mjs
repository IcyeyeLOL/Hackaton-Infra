// Protocol checks for combo 05. Run: node --test "projects/05-mini-mcp-server/*.test.mjs"
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const server = path.join(import.meta.dirname, 'server.mjs');
function talk(messages, ...args) {
  const input = messages.map(m => typeof m === 'string' ? m : JSON.stringify({ jsonrpc: '2.0', ...m })).join('\n') + '\n';
  const run = spawnSync(process.execPath, [server, ...args], { input, encoding: 'utf8', timeout: 2000 });
  return { replies: run.stdout.trim().split('\n').map(l => JSON.parse(l)), stderr: run.stderr };
}
const call = (id, name, args) => ({ id, method: 'tools/call', params: { name, arguments: args } });
const search = (id, args) => call(id, 'notes_search_notes', args);
const read = (id, args) => call(id, 'notes_read_note', args);
const text = reply => reply.result.content[0].text;

test('handshake echoes a known version and falls back on an unknown one', () => {
  const { replies, stderr } = talk([
    { id: 1, method: 'initialize', params: { protocolVersion: '2025-03-26' } },
    { method: 'notifications/initialized' },
    { id: 2, method: 'initialize', params: { protocolVersion: '1999-01-01' } },
    { id: 3, method: 'ping', params: null },
  ]);
  assert.equal(replies.length, 3); // the notification got no reply
  assert.equal(replies[0].result.protocolVersion, '2025-03-26');
  assert.equal(replies[1].result.protocolVersion, '2025-06-18');
  assert.deepEqual(replies[2].result, {});
  assert.match(stderr, /notes-mcp-server reading/); // logs stay off stdout
});

test('lists two read-only tools, searches with a limit and reads a sample note', () => {
  const { replies } = talk([
    { id: 1, method: 'tools/list' },
    search(2, { query: 'rate limit' }),
    search(3, { query: 'e', limit: 1 }),
    search(4, { query: 'zzz' }),
    read(5, { path: 'demo-script.md' }),
  ]);
  const { tools } = replies[0].result;
  assert.deepEqual(tools.map(t => t.name), ['notes_search_notes', 'notes_read_note']);
  assert.deepEqual(tools.map(t => Object.keys(t.inputSchema.properties)), [['query', 'limit'], ['path']]);
  for (const t of tools) assert.deepEqual(t.annotations,
    { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false });
  assert.equal(text(replies[1]), 'rate-limits.md: # Rate limit plan');
  assert.match(text(replies[2]), /^demo-script\.md: .*\n2 more\. Narrow the query/);
  assert.match(text(replies[3]), /No matches/);
  assert.match(text(replies[4]), /recorded take/);
});

test('bad input says what to try next', () => {
  const { replies } = talk([
    'not json',
    '{"id":9}',
    { id: 1, method: 'nope' },
    call(2, 'delete_note', {}),
    search(3, { query: ' ' }),
    search(4, { query: 'e', limit: 51 }),
    read(5, {}),
    read(6, { path: 'missing.md' }),
  ]);
  assert.deepEqual(replies.slice(0, 4).map(r => r.error.code), [-32700, -32600, -32601, -32602]);
  assert.ok(replies.slice(4).every(r => r.result.isError));
  const expected = [/query is required/, /1 to 50/, /path is required/, /Call notes_search_notes/];
  expected.forEach((pattern, i) => assert.match(text(replies[i + 4]), pattern));
});

test('reads a folder given as an argument and refuses paths and links outside it', t => {
  const base = mkdtempSync(path.join(tmpdir(), 'combo05-'));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  for (const dir of ['vault/sub', 'vault/.obsidian', 'outside']) mkdirSync(path.join(base, dir), { recursive: true });
  for (const file of ['secret.md', 'outside/leak.md', 'vault/.obsidian/x.md']) writeFileSync(path.join(base, file), 'hidden word');
  writeFileSync(path.join(base, 'vault', 'sub', 'ok.md'), 'visible word');
  // A junction needs no special rights on Windows. Other systems ignore the type and make a symlink.
  symlinkSync(path.join(base, 'outside'), path.join(base, 'vault', 'link'), 'junction');
  const { replies } = talk([
    search(1, { query: 'word' }),
    read(2, { path: 'sub\\ok.md' }),
    read(3, { path: 'link/leak.md' }),
    read(4, { path: '../secret.md' }),
    read(5, { path: '..\\secret.md' }),
    read(6, { path: path.join(base, 'secret.md') }),
  ], path.join(base, 'vault'));
  assert.equal(text(replies[0]), 'sub/ok.md: visible word');
  assert.equal(text(replies[1]), 'visible word');
  assert.ok(replies[2].result.isError);
  assert.doesNotMatch(text(replies[2]), /hidden/);
  for (const reply of replies.slice(3)) assert.match(text(reply), /outside the notes folder/);
});
