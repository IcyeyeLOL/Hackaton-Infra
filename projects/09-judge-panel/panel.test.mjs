import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { panel } from "./panel.mjs";

const sample = JSON.parse(readFileSync(path.join(import.meta.dirname, "scores.json"), "utf8"));
const weights = { runs: 2, demo: 1 };
const s = (criterion, score, evidence = "server.mjs", persona = "p") => ({ persona, criterion, score, evidence });
const reasons = (scores) => panel({ weights, scores }).dropped.map((d) => d.reason);
const cli = (file) => spawnSync(process.execPath, [path.join(import.meta.dirname, "panel.mjs"), file], { encoding: "utf8" });

test("stored panel: total, tied disagreement and the ranked fix-first list", () => {
  const r = panel(sample);
  assert.deepEqual([r.dropped, r.unscored], [[], []]);
  assert.equal(r.total.toFixed(1), "16.3");
  assert.deepEqual(r.disagreement, { spread: 1, ids: ["ai_tooling", "four_days"] });
  assert.deepEqual(r.fixList.map((f) => f.id), ["real_problem", "ai_tooling", "runs", "four_days"]);
});

test("blank evidence, bad scores, typos and repeats are dropped with a reason", () => {
  assert.deepEqual(reasons([
    s("runs", 3, "   "), s("runs", 50), s("runs", "4"), s("runz", 1),
    s("demo", 3), s("demo", 3),
  ]), ["no evidence", "score not 1 to 5", "score not 1 to 5", "unknown criterion", "scored twice"]);
});

test("evidence must name a file or a command", () => {
  assert.deepEqual(reasons([s("runs", 3, "Felt solid. Very solid.")]), ["evidence names no file or command"]);
  assert.deepEqual(reasons([s("runs", 3, "node --test passed"), s("demo", 3, "see README.md")]), []);
});

test("a criterion with no usable score leaves the total and is named", () => {
  const r = panel({ weights, scores: [s("runs", 3, ""), s("demo", 3)] });
  assert.deepEqual([r.total, r.max, r.unscored], [3, 5, ["runs"]]);
});

test("no scores, or full marks, leaves nothing to fix and no disagreement", () => {
  for (const scores of [[], [s("runs", 5), s("demo", 5)]]) {
    const r = panel({ weights, scores });
    assert.deepEqual([r.fixList, r.disagreement.ids], [[], []]);
  }
});

test("bad weights or scores are refused instead of printing NaN", () => {
  for (const bad of [{ scores: [] }, { weights: {}, scores: [] }, { weights: { runs: "2" }, scores: [] }])
    assert.throws(() => panel(bad), /weights/);
  assert.throws(() => panel({ weights }), /scores must be a list/);
});

test("command line prints the list, and names a file it cannot score", (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), "panel-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const bad = path.join(dir, "bad.json");
  writeFileSync(bad, "{");
  const good = cli(path.join(import.meta.dirname, "scores.json"));
  assert.equal(good.status, 0);
  assert.match(good.stdout, /fix first:\r?\n {2}1\. real_problem \(3\.0 points/);
  const failed = cli(bad);
  assert.equal(failed.status, 1);
  assert.match(failed.stderr, /cannot score .*bad\.json/);
});
