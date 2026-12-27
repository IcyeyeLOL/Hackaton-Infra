// Ranks hackathon ideas: knockouts first, then weighted criteria. Unanswered scores stay unranked.
// Run: node score.mjs ideas.json [criteria.json]     Without files it shows the built-in example
// criteria.json is looked for next to the ideas. Write it from the criteria in the event note, never from the example.
// Guide: README.md in this folder
import { readFileSync } from "node:fs";
import path from "node:path";

export function score(ideas, { criteria, knockouts }) {
  const out = { ranked: [], removed: [], unanswered: [], tooClose: false };
  for (const idea of ideas) {
    const failed = knockouts.filter((k) => idea.knockouts?.[k] === "no");
    if (failed.length) {
      out.removed.push({ name: idea.name, reason: failed.join(", ") });
      continue;
    }
    const missing = [
      ...knockouts.filter((k) => idea.knockouts?.[k] !== "yes"),
      ...criteria.filter((c) => !inRange(idea.scores?.[c.id])).map((c) => c.id),
    ];
    if (missing.length) {
      out.unanswered.push({ name: idea.name, missing });
      continue;
    }
    const total = criteria.reduce((sum, c) => sum + c.weight * idea.scores[c.id], 0);
    out.ranked.push({ name: idea.name, total });
  }
  out.ranked.sort((a, b) => b.total - a.total);
  const [first, second] = out.ranked;
  out.tooClose = Boolean(second) && (first.total - second.total) / first.total <= 0.05;
  return out;
}

const inRange = (n) => Number.isInteger(n) && n >= 1 && n <= 5;

export function report(result) {
  const lines = ["rank  total  idea"];
  result.ranked.forEach((r, i) => lines.push(`${i + 1}     ${String(r.total).padEnd(5)}  ${r.name}`));
  for (const r of result.removed) lines.push(`removed: ${r.name} (failed ${r.reason})`);
  for (const u of result.unanswered)
    for (const m of u.missing) lines.push(`unanswered: ${m} (${u.name})`);
  if (result.tooClose) lines.push("too close, run council");
  return lines.join("\n");
}

if (process.argv[1] === import.meta.filename) {
  const [ideas = path.join(import.meta.dirname, "ideas.json"), criteria = path.join(path.dirname(ideas), "criteria.json")] = process.argv.slice(2);
  try {
    const load = (f) => JSON.parse(readFileSync(f, "utf8"));
    console.log(report(score(load(ideas).ideas, load(criteria))));
    if (!process.argv[2]) console.log("\nThis is the built-in example. For your own ideas: node score.mjs ideas.json [criteria.json]");
  } catch (error) {
    console.error(`cannot score: ${error.message}`);
    process.exitCode = 2;
  }
}
