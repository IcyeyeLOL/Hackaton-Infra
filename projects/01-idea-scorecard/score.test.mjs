import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { score, report } from "./score.mjs";

const load = (f) => JSON.parse(readFileSync(path.join(import.meta.dirname, f), "utf8"));
const config = load("criteria.json");
const yes = { fits_rules: "yes", demo_under_2_min: "yes", core_in_half_the_time: "yes" };
const idea = (name, n, knockouts = yes) => ({
  name, knockouts, scores: { runs: n, real_problem: n, ai_tooling: n, in_time: n },
});

test("one no removes the idea and prints the reason", () => {
  const out = score([idea("big", 5, { ...yes, core_in_half_the_time: "no" })], config);
  assert.equal(out.ranked.length, 0);
  assert.match(report(out), /removed: big \(failed core_in_half_the_time\)/);
});

test("a missing score or knockout answer is unanswered, not zero", () => {
  const gap = idea("gap", 4);
  delete gap.scores.real_problem;
  const out = score([gap, idea("mute", 4, { fits_rules: "yes" })], config);
  assert.equal(out.ranked.length, 0);
  assert.match(report(out), /unanswered: real_problem \(gap\)/);
  assert.match(report(out), /unanswered: demo_under_2_min \(mute\)/);
});

test("clear winner does not ask for a council", () => {
  const out = score([idea("low", 2), idea("high", 4)], config);
  assert.equal(out.ranked[0].name, "high");
  assert.equal(out.tooClose, false);
});

test("a gap of exactly 5 percent is still too close", () => {
  const pair = (top, next) => score(
    [top, next].map((s, i) => ({ name: `i${i}`, scores: { a: s[0], b: s[1] } })),
    { knockouts: [], criteria: [{ id: "a", weight: 3 }, { id: "b", weight: 1 }] },
  );
  assert.equal(pair([5, 5], [5, 4]).tooClose, true); // 20 vs 19
  assert.equal(pair([5, 5], [5, 3]).tooClose, false); // 20 vs 18
});

test("the documented command prints the table", () => {
  const run = spawnSync(process.execPath, [path.join(import.meta.dirname, "score.mjs")], { encoding: "utf8" });
  assert.equal(run.status, 0);
  assert.match(run.stdout, /^rank  total  idea\r?\n1 /);
});

test("your own ideas and criteria are scored, from any folder", (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), "score-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const run = (...args) => spawnSync(process.execPath, [path.join(import.meta.dirname, "score.mjs"), ...args], { cwd: dir, encoding: "utf8" });
  writeFileSync(path.join(dir, "ideas.json"), JSON.stringify({ ideas: [{ name: "My own idea", scores: { design: 5 } }] }));
  assert.equal(run("ideas.json").status, 2, "the example's criteria are never used for your ideas");
  assert.match(run("ideas.json").stderr, /criteria\.json/);
  writeFileSync(path.join(dir, "criteria.json"), JSON.stringify({ criteria: [{ id: "design", weight: 3 }], knockouts: [] }));
  assert.match(run("ideas.json").stdout, /^rank  total  idea\r?\n1     15     My own idea\r?\n$/);
  copyFileSync(path.join(dir, "criteria.json"), path.join(dir, "other.json"));
  assert.match(run("ideas.json", "other.json").stdout, /My own idea/);
  assert.match(run().stdout, /This is the built-in example/);
});

test("sample data: one removed, one unanswered, top two too close", () => {
  const out = score(load("ideas.json").ideas, config);
  assert.deepEqual(out.ranked.map((r) => r.total), [16, 16]);
  assert.equal(out.removed.length, 1);
  assert.equal(out.unanswered.length, 1);
  assert.match(report(out), /too close, run council/);
});
