// Code grader for two caller-labelling prompts (see EVAL.md): pass mark per prompt, then a two-sided sign test.
// Run: node duel.mjs [cases.json]   (exit 1 if neither prompt passes or the file is invalid)
// Guide: README.md in this folder
import { readFileSync } from "node:fs";
import path from "node:path";

export const LABELS = ["book", "move", "cancel", "other"];
export const PASS_RATE = 0.9;

export const normalise = (s) =>
  String(s ?? "").toLowerCase().replace(/[.!?"']/g, "").replace(/\s+/g, " ").trim();

export function signTest(wins, losses) {
  const n = wins + losses;
  let term = 1;
  let tail = 0;
  for (let k = 0; k <= Math.min(wins, losses); k++) {
    tail += term;
    term = (term * (n - k)) / (k + 1);
  }
  return Math.min(1, (2 * tail) / 2 ** n);
}

export function verdict(wins, losses) {
  if (wins + losses < 6 || signTest(wins, losses) > 0.1) return "too close to call";
  return wins > losses ? "A" : "B";
}

// Passes at PASS_RATE correct AND no false cancel, since that would drop a real appointment.
export function grade(cases, key) {
  const missed = cases.filter((c) => normalise(c[key]) !== c.expected).map((c) => c.id);
  const falseCancels = cases.filter((c) => c.expected !== "cancel" && normalise(c[key]) === "cancel").map((c) => c.id);
  const correct = cases.length - missed.length;
  const pass = correct >= Math.ceil(PASS_RATE * cases.length) && falseCancels.length === 0;
  return { correct, total: cases.length, missed, falseCancels, pass };
}

export function duel(cases) {
  if (!cases?.length) throw new Error("no cases");
  if (new Set(cases.map((c) => c.id)).size !== cases.length) throw new Error("duplicate case id");
  for (const c of cases) {
    if (!LABELS.includes(c.expected)) throw new Error(`case ${c.id}: bad expected label`);
    if (typeof c.a !== "string" || typeof c.b !== "string") throw new Error(`case ${c.id}: missing answer`);
  }
  const a = grade(cases, "a");
  const b = grade(cases, "b");
  const wins = b.missed.filter((id) => !a.missed.includes(id));
  const losses = a.missed.filter((id) => !b.missed.includes(id));
  const ties = cases.length - wins.length - losses.length;
  return { a, b, wins, losses, ties, p: signTest(wins.length, losses.length), verdict: verdict(wins.length, losses.length) };
}

if (process.argv[1] === import.meta.filename) {
  const file = process.argv[2] ?? path.join(import.meta.dirname, "cases.json");
  const data = JSON.parse(readFileSync(file, "utf8"));
  const r = duel(data.cases);
  if (data.note) console.log(data.note);
  for (const [name, g] of [["A", r.a], ["B", r.b]]) {
    console.log(`${name}: ${g.pass ? "PASS" : "FAIL"} ${g.correct}/${g.total}, missed: ${g.missed.join(", ") || "none"}, false cancels: ${g.falseCancels.join(", ") || "none"}`);
  }
  console.log(`A wins ${r.wins.length}, B wins ${r.losses.length}, ties ${r.ties}, p = ${r.p.toFixed(4)}`);
  console.log(`verdict: ${r.verdict}`);
  if (!r.a.pass && !r.b.pass) process.exitCode = 1;
}
