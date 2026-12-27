// Merges judge-persona scores: drops unusable scores, shows disagreement and what to fix first.
// Run: node projects/09-judge-panel/panel.mjs [scores.json]
// Guide: README.md in this folder
import { readFileSync } from "node:fs";
import path from "node:path";

// shortcut: only checks that the text mentions a file or command, not that it is true. Verify by hand.
const CITES = /[\w-]\.(mjs|js|json|md)\b|\b(node --|npm |git |grep |curl )/;

export function panel({ weights, scores }) {
  if (!Object.values(weights ?? {}).every((w) => Number.isFinite(w) && w > 0) || !Object.keys(weights ?? {}).length)
    throw new Error("weights must name at least one criterion, each with a number above 0");
  if (!Array.isArray(scores)) throw new Error("scores must be a list");
  const dropped = [];
  const kept = [];
  const seen = new Set();
  for (const score of scores) {
    const key = `${score.persona}/${score.criterion}`;
    const evidence = String(score.evidence ?? "").trim();
    const reason = !Object.hasOwn(weights, score.criterion) ? "unknown criterion"
      : !evidence ? "no evidence"
      : !CITES.test(evidence) ? "evidence names no file or command"
      : ![1, 2, 3, 4, 5].includes(score.score) ? "score not 1 to 5"
      : seen.has(key) ? "scored twice" : null;
    if (reason) dropped.push({ ...score, reason });
    else {
      seen.add(key);
      kept.push(score);
    }
  }
  const rows = [];
  const unscored = [];
  for (const [id, weight] of Object.entries(weights)) {
    const values = kept.filter((s) => s.criterion === id).map((s) => s.score);
    if (!values.length) {
      unscored.push(id);
      continue;
    }
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    rows.push({ id, weight, mean, spread: Math.max(...values) - Math.min(...values), gain: weight * (5 - mean) });
  }
  const spread = Math.max(0, ...rows.map((r) => r.spread));
  return {
    dropped,
    unscored,
    total: rows.reduce((sum, r) => sum + r.weight * r.mean, 0),
    max: rows.reduce((sum, r) => sum + r.weight * 5, 0),
    disagreement: { spread, ids: spread ? rows.filter((r) => r.spread === spread).map((r) => r.id) : [] },
    fixList: rows.filter((r) => r.gain > 0).sort((a, b) => b.gain - a.gain),
  };
}

if (process.argv[1] === import.meta.filename) {
  const file = process.argv[2] ?? path.join(import.meta.dirname, "scores.json");
  try {
    const r = panel(JSON.parse(readFileSync(file, "utf8")));
    for (const d of r.dropped) console.log(`dropped (${d.reason}): ${d.persona} on ${d.criterion}`);
    for (const id of r.unscored) console.log(`unscored: ${id}`);
    console.log(`weighted total: ${r.total.toFixed(1)} of ${r.max}`);
    const { ids, spread } = r.disagreement;
    console.log(`most disagreement: ${ids.length ? `${ids.join(", ")} (spread ${spread})` : "none"}`);
    console.log(r.fixList.length ? "fix first:" : "fix first: nothing to gain");
    r.fixList.forEach((row, i) => console.log(`  ${i + 1}. ${row.id} (${row.gain.toFixed(1)} points to gain)`));
  } catch (error) {
    console.error(`cannot score ${file}: ${error.message}`);
    process.exitCode = 1;
  }
}
