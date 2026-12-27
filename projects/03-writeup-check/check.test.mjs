import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { check } from "./check.mjs";

const read = (f) => readFileSync(path.join(import.meta.dirname, f), "utf8");
const facts = JSON.parse(read("facts.json"));
const writeup = read("WRITEUP.md");

test("the sample write-up passes", () => {
  assert.deepEqual(check(writeup, facts), []);
});

test("the command prints ok, or exits 1 on a bad file", () => {
  const run = (...args) => spawnSync(process.execPath, [path.join(import.meta.dirname, "check.mjs"), ...args], { encoding: "utf8" });
  const good = run();
  assert.equal(good.status, 0);
  assert.match(good.stdout, /^ok: 0 problems\r?\nThis is the built-in example/);
  const bad = run(path.join(import.meta.dirname, "check.mjs"));
  assert.equal(bad.status, 1);
  assert.match(bad.stdout, /missing section: Problem/);
});

test("your own write-up is held against your own facts, from any folder", (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), "writeup-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const run = (...args) => spawnSync(process.execPath, [path.join(import.meta.dirname, "check.mjs"), ...args], { cwd: dir, encoding: "utf8" });
  writeFileSync(path.join(dir, "WRITEUP.md"), "## Why\nSaves 9 calls [c1].\n");
  assert.equal(run("WRITEUP.md").status, 2, "the example's facts are never used for your write-up");
  writeFileSync(path.join(dir, "facts.json"), JSON.stringify({ sections: ["Why"], claims: [{ id: "c1", text: "9 calls", evidence: "log.txt" }] }));
  assert.match(run("WRITEUP.md").stdout, /c1 evidence not found: log\.txt/);
  writeFileSync(path.join(dir, "log.txt"), "9");
  assert.equal(run("WRITEUP.md").stdout.trim(), "ok: 0 problems");
});

test("a missing section is named", () => {
  const out = check(writeup.replace("## What is next", "## Later"), facts);
  assert.deepEqual(out, ["missing section: What is next"]);
});

test("a claim with no evidence, an unknown claim and a dead path all fail", () => {
  const bad = { ...facts, claims: [{ id: "c1", evidence: "" }, { id: "c2", evidence: "nope.txt" }] };
  const out = check("[c1]\n[c2]\n[c9]", { ...bad, sections: [] });
  assert.deepEqual(out, [
    "line 1: c1 has no evidence",
    "line 2: c2 evidence not found: nope.txt",
    "line 3: c9 has no evidence",
  ]);
});

test("a number with no claim and a filler word fail", () => {
  const out = check("It is 3 times faster.\nA seamless demo.", { ...facts, sections: [] });
  assert.deepEqual(out, ['line 1: number without a claim', 'line 2: filler "seamless"']);
});

test("a number that differs from the cited claim fails", () => {
  const out = check(writeup.replace("26 tests pass [c1]", "12 tests pass [c1]"), facts);
  assert.equal(out.length, 1);
  assert.match(out[0], /12 is not in the cited claim/);
});
