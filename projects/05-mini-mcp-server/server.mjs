// Combo 05: a read-only MCP server over a folder of Markdown notes (stdio, JSON-RPC 2.0, one message per line).
// Run: node projects/05-mini-mcp-server/server.mjs [notes-folder]   (default: the notes/ folder beside this file)
// Guide: README.md in this folder
// A real entry should use the official SDK. This is hand-written only to show tool design without an install.
import { readdirSync, readFileSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { createInterface } from 'node:readline';

const root = realpathSync(process.argv[2] ?? path.join(import.meta.dirname, 'notes'));
// The initialize handshake used here is the 2025 one. Check the current spec before reusing these.
const VERSIONS = ['2025-06-18', '2025-03-26'];

// Only .md files that really live inside the folder: no dot folders, nothing reached through a link to outside.
const listNotes = () => readdirSync(root, { recursive: true })
  .map(f => f.replaceAll('\\', '/'))
  .filter(f => f.endsWith('.md') && !f.split('/').some(part => part.startsWith('.'))
    && realpathSync(path.join(root, f)).startsWith(root + path.sep))
  .sort();
const load = file => readFileSync(path.join(root, file), 'utf8');

function searchNotes({ query, limit = 20 }) {
  if (typeof query !== 'string' || !query.trim()) throw new Error('query is required. Pass one word or a short phrase.');
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new Error('limit must be a whole number from 1 to 50.');
  const needle = query.trim().toLowerCase();
  const hits = listNotes().flatMap(file => {
    const line = [file, ...load(file).split(/\r?\n/)].find(l => l.toLowerCase().includes(needle));
    return line === undefined ? [] : [`${file}: ${line.slice(0, 160)}`];
  });
  if (!hits.length) return 'No matches. Try a single shorter word.';
  const more = hits.length > limit ? `\n${hits.length - limit} more. Narrow the query or raise limit (up to 50).` : '';
  return hits.slice(0, limit).join('\n') + more;
}

function readNote({ path: rel }) {
  if (typeof rel !== 'string' || !rel) throw new Error('path is required. Call notes_search_notes to get a valid path.');
  const wanted = rel.replaceAll('\\', '/');
  if (path.isAbsolute(wanted) || wanted.split('/').includes('..'))
    throw new Error('That path is outside the notes folder. Pass a relative path returned by notes_search_notes.');
  if (!listNotes().includes(wanted)) throw new Error(`No note at "${wanted}". Call notes_search_notes to get a valid path.`);
  return load(wanted);
}

const annotations = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const string = description => ({ type: 'string', description });
const TOOLS = {
  notes_search_notes: { run: searchNotes,
    description: 'Find Markdown notes whose path or text contains a phrase (case-insensitive, not fuzzy). '
      + 'Returns "path: matching line", one per note. Use notes_read_note for the full text.',
    inputSchema: { type: 'object', required: ['query'], properties: {
      query: string('Phrase to find, for example "rate limit"'),
      limit: { type: 'integer', minimum: 1, maximum: 50, default: 20, description: 'Most notes to return' } } } },
  notes_read_note: { run: readNote,
    description: 'Read the whole text of one Markdown note. To find a path, call notes_search_notes first.',
    inputSchema: { type: 'object', required: ['path'], properties: {
      path: string('Relative path from notes_search_notes, for example "ideas/demo.md"') } } },
};

const fail = (id, code, message) => ({ id, error: { code, message } });

// Protocol logic returns the reply and knows nothing about the transport.
function handle({ id, method, params }) {
  if (id === undefined) return; // notifications, such as notifications/initialized, get no reply
  if (method === 'initialize') return { id, result: {
    protocolVersion: VERSIONS.includes(params?.protocolVersion) ? params.protocolVersion : VERSIONS[0],
    capabilities: { tools: {} }, serverInfo: { name: 'notes-mcp-server', version: '0.1.0' } } };
  if (method === 'ping') return { id, result: {} };
  if (method === 'tools/list') return { id, result: { tools:
    Object.entries(TOOLS).map(([name, { run, ...tool }]) => ({ name, ...tool, annotations })) } };
  if (method !== 'tools/call') return fail(id, -32601, `Unknown method ${method}`);
  if (!Object.hasOwn(TOOLS, params?.name)) return fail(id, -32602, `Unknown tool. Use ${Object.keys(TOOLS).join(' or ')}.`);
  try {
    return { id, result: { content: [{ type: 'text', text: TOOLS[params.name].run(params.arguments ?? {}) }] } };
  } catch (error) {
    // File system errors carry local paths, so only our own messages reach the client.
    console.error(error);
    const text = error.code ? 'Could not read the notes folder. Check that it still exists.' : error.message;
    return { id, result: { content: [{ type: 'text', text }], isError: true } };
  }
}

// stdio transport: one JSON message per line.
function receive(line) {
  let msg;
  try { msg = JSON.parse(line); } catch { return fail(null, -32700, 'Parse error: send one JSON object per line.'); }
  if (msg?.jsonrpc !== '2.0' || typeof msg.method !== 'string') return fail(msg?.id ?? null, -32600, 'Invalid request.');
  return handle(msg);
}

console.error(`notes-mcp-server reading ${root}`);
createInterface({ input: process.stdin }).on('line', line => {
  const reply = line.trim() && receive(line);
  if (reply) process.stdout.write(JSON.stringify({ jsonrpc: '2.0', ...reply }) + '\n');
});
