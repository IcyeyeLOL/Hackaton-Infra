// Shows what a team of subagents said to each other, and what it cost. Only reads the transcripts Claude Code keeps on this computer.
//   node talk.mjs                the newest session of this project in which subagents wrote to each other
//   node talk.mjs <session id>   that session
//   Add "all" to see every team of the session and not only the newest one.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const project = path.resolve(import.meta.dirname, '../../../..');
const root = path.join(os.homedir(), '.claude', 'projects', project.replace(/[^a-zA-Z0-9]/g, '-'));
const num = (n) => n.toLocaleString('en-US');

function team(session) {
  const dir = path.join(root, session, 'subagents');
  const ids = fs.existsSync(dir) ? fs.readdirSync(dir).flatMap((f) => f.match(/^agent-(.+)\.jsonl$/)?.[1] ?? []) : [];
  const names = { main: 'Lead' }, messages = new Map(), agents = new Map();
  for (const id of ids) {
    const meta = path.join(dir, `agent-${id}.meta.json`);
    names[id] = (fs.existsSync(meta) && JSON.parse(fs.readFileSync(meta, 'utf8')).description) || id;
  }
  for (const id of ids) {
    const calls = new Map();
    for (const line of fs.readFileSync(path.join(dir, `agent-${id}.jsonl`), 'utf8').split('\n').filter(Boolean)) {
      const { timestamp, message } = JSON.parse(line);
      if (!timestamp || message?.role !== 'assistant') continue;
      if (message.usage) calls.set(message.id, message.usage);
      for (const part of [message.content].flat()) {
        if (part.name === 'SendMessage' && part.input?.to in names) messages.set(part.id, { at: Date.parse(timestamp), from: id, ...part.input });
      }
    }
    const all = [...calls.values()], sum = (k) => all.reduce((n, u) => n + (u[k] ?? 0), 0);
    const read = (u) => (u.input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0);
    if (all.length) agents.set(id, { start: read(all[0]), fresh: sum('input_tokens') + sum('cache_creation_input_tokens'), cached: sum('cache_read_input_tokens'), out: sum('output_tokens') });
  }
  return { names, agents, messages: [...messages.values()].sort((a, b) => a.at - b.at) };
}

const newest = () => (fs.existsSync(root) ? fs.readdirSync(root) : [])
  .filter((s) => fs.existsSync(path.join(root, s, 'subagents')))
  .sort((a, b) => fs.statSync(path.join(root, b, 'subagents')).mtimeMs - fs.statSync(path.join(root, a, 'subagents')).mtimeMs)
  .find((s) => team(s).messages.length);

// Agents who wrote to each other are one team.
function teams(messages) {
  let found = [];
  for (const m of messages) {
    const pair = [m.from, m.to].filter((id) => id !== 'main'), mine = found.filter((t) => pair.some((id) => t.has(id)));
    found = [...found.filter((t) => !mine.includes(t)), new Set([...mine.flatMap((t) => [...t]), ...pair])];
  }
  return found;
}

const args = process.argv.slice(2), session = args.find((a) => a !== 'all') ?? newest();
const { names, agents, messages: said } = session ? team(session) : { messages: [] };
if (!said.length) { console.error('No subagents wrote to each other here.'); process.exit(1); }
const found = teams(said), last = found.find((t) => t.has(said.at(-1).from));
const messages = args.includes('all') ? said : said.filter((m) => last.has(m.from));
const time = (m) => new Date(m.at).toLocaleTimeString('en-GB');
for (const m of messages) console.log(`${time(m)}  ${names[m.from]} to ${names[m.to]}: ${m.message.replace(/\s+/g, ' ')}`);
console.log(`\n${messages.length} messages between ${time(messages[0])} and ${time(messages.at(-1))}`);
if (messages.length < said.length) console.log(`This is the newest of ${found.length} teams in this session. Add "all" to see the others.`);
for (const id of new Set(messages.map((m) => m.from))) {
  const a = agents.get(id);
  console.log(`${names[id]}: started with ${num(a.start)} tokens, then ${num(a.fresh)} new, ${num(a.cached)} from the cache, ${num(a.out)} written`);
}
