// Plays the agent: starts the server, calls both tools and prints the answers.
// Run: node projects/05-mini-mcp-server/demo.mjs
import { spawn } from 'node:child_process';
import path from 'node:path';
import { createInterface } from 'node:readline';

const server = spawn(process.execPath, [path.join(import.meta.dirname, 'server.mjs')], { stdio: ['pipe', 'pipe', 'ignore'] });
const replies = createInterface({ input: server.stdout })[Symbol.asyncIterator]();
const calls = [
  ['notes_search_notes', { query: 'rate limit' }],
  ['notes_read_note', { path: '../server.mjs' }],
];
for (const [name, args] of calls) {
  server.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } })}\n`);
  const { result } = JSON.parse((await replies.next()).value);
  console.log(`${name} ${JSON.stringify(args)}\n  ${result.isError ? 'refused: ' : ''}${result.content[0].text}`);
}
server.stdin.end();
