// Groups local Markdown tickets into waves that can run at the same time and prints the longest chain.
// Run: node projects/02-ticket-waves/waves.mjs [tickets.md]
// Guide: README.md in this folder
import { readFileSync } from "node:fs";
import path from "node:path";

export function parse(markdown) {
  const tickets = [];
  let current = null;
  for (const line of markdown.split(/\r?\n/)) {
    if (line.startsWith("# ")) {
      const head = line.match(/^# (\d+):\s*(.+)$/);
      current = head ? { id: head[1], title: head[2], blockers: null } : null;
      if (current) tickets.push(current);
      continue;
    }
    const edge = current && line.match(/^\*\*Blocked by:\*\*\s*(.+)$/);
    if (edge) {
      current.blockers = /^none\b/i.test(edge[1])
        ? []
        : edge[1].split(",").map((b) => b.trim().match(/^\d+/)?.[0] ?? b.trim());
    }
  }
  if (!tickets.length) throw new Error('no tickets found: each starts with "# 01: Title"');
  const bare = tickets.find((t) => !t.blockers);
  if (bare) throw new Error(`ticket ${bare.id} has no "Blocked by" line`);
  return tickets;
}

export function waves(tickets) {
  const ids = new Set(tickets.map((t) => t.id));
  const twice = tickets.find((t, i) => tickets.findIndex((o) => o.id === t.id) !== i);
  if (twice) throw new Error(`ticket number ${twice.id} is used twice`);
  for (const t of tickets)
    for (const b of t.blockers)
      if (!ids.has(b)) throw new Error(`ticket ${t.id} is blocked by unknown ticket "${b}"`);
  const done = new Set();
  const out = [];
  while (done.size < tickets.length) {
    const wave = tickets.filter((t) => !done.has(t.id) && t.blockers.every((b) => done.has(b)));
    if (!wave.length) {
      const stuck = tickets.filter((t) => !done.has(t.id)).map((t) => t.id);
      throw new Error(`cycle among: ${stuck.join(", ")}`);
    }
    wave.forEach((t) => done.add(t.id));
    out.push(wave);
  }
  return out;
}

export function longestChain(tickets) {
  const chain = new Map();
  for (const t of waves(tickets).flat()) {
    const before = t.blockers.map((b) => chain.get(b)).sort((a, b) => b.length - a.length)[0] ?? [];
    chain.set(t.id, [...before, t]);
  }
  return [...chain.values()].sort((a, b) => b.length - a.length)[0] ?? [];
}

if (process.argv[1] === import.meta.filename) {
  const file = process.argv[2] ?? path.join(import.meta.dirname, "tickets.md");
  try {
    const tickets = parse(readFileSync(file, "utf8"));
    waves(tickets).forEach((w, i) =>
      console.log(`wave ${i + 1}: ${w.map((t) => `${t.id} ${t.title}`).join(" | ")}`));
    console.log(`longest chain: ${longestChain(tickets).map((t) => t.id).join(" > ")}`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
