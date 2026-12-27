import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { duel, grade, normalise, signTest, verdict } from "./duel.mjs";

const { cases } = JSON.parse(readFileSync(path.join(import.meta.dirname, "cases.json"), "utf8"));

test("known sign test values", () => {
  assert.equal(signTest(8, 0), 0.0078125);
  assert.equal(signTest(5, 3), 0.7265625);
  assert.equal(signTest(3, 5), 0.7265625);
  assert.equal(signTest(0, 0), 1);
  assert.equal(signTest(4, 4), 1);
});

test("verdict needs both p and at least 6 decisive cases", () => {
  assert.equal(verdict(8, 0), "A");
  assert.equal(verdict(0, 8), "B");
  assert.equal(verdict(5, 0), "too close to call");
  assert.equal(verdict(6, 1), "too close to call");
});

test("match ignores case, punctuation and spaces only", () => {
  assert.equal(normalise(" Billing. "), "billing");
  assert.notEqual(normalise("billing issue"), "billing");
});

test("recorded run: B alone gets case 8, too little to call", () => {
  const r = duel(cases);
  assert.deepEqual([r.wins, r.losses, r.ties], [[], [8], 11]);
  assert.equal(r.p, 1);
  assert.equal(r.verdict, "too close to call");
  assert.deepEqual([r.a.correct, r.b.correct, r.a.pass, r.b.pass], [11, 12, true, true]);
});

const row = (expected, a, id) => ({ id, expected, a });
const right = (n) => Array.from({ length: n }, (_, i) => row("book", "book", i));

test("pass mark: 11 of 12 passes, 10 fails, one false cancel fails", () => {
  assert.equal(grade([...right(11), row("book", "other", 11)], "a").pass, true);
  assert.equal(grade([...right(10), row("book", "other", 10), row("book", "move", 11)], "a").pass, false);
  assert.equal(grade([...right(11), row("move", "Cancel.", 11)], "a").pass, false);
});

test("bad input is rejected, not scored", () => {
  assert.throws(() => duel([]), /no cases/);
  assert.throws(() => duel([{ id: 1, expected: "bok", a: "", b: "" }]), /bad expected/);
  assert.throws(() => duel([{ id: 1, expected: "book", a: "book" }]), /missing answer/);
});

const pairs = (n, a, b) => Array.from({ length: n }, (_, i) => ({ id: i, expected: "book", a, b }));

test("duel names the right winner, from 6 decisive cases up", () => {
  assert.equal(duel(pairs(8, "book", "other")).verdict, "A");
  assert.equal(duel(pairs(8, "other", "book")).verdict, "B");
  assert.equal(duel(pairs(6, "book", "other")).verdict, "A");
  assert.equal(duel(pairs(5, "book", "other")).verdict, "too close to call");
});

test("decoy answer sheets fail the pass mark", () => {
  const decoys = [() => "other", () => "cancel", () => "book, move, cancel or other", () => "", (c) => "not " + c.expected];
  for (const decoy of decoys) {
    assert.equal(grade(cases.map((c) => ({ ...c, a: decoy(c) })), "a").pass, false);
  }
});

test("duplicate ids are rejected", () => {
  assert.throws(() => duel([...pairs(1, "book", "book"), ...pairs(1, "book", "other")]), /duplicate/);
});

test("command line: exit 0 when a prompt passes, 1 when none does or the file is bad", () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), "duel-"));
  const run = (data) => {
    const file = path.join(dir, "c.json");
    writeFileSync(file, JSON.stringify(data));
    return spawnSync(process.execPath, [path.join(import.meta.dirname, "duel.mjs"), file], { encoding: "utf8" });
  };
  try {
    const ok = run({ note: "sample note", cases: pairs(8, "book", "other") });
    assert.equal(ok.status, 0);
    assert.match(ok.stdout, /sample note[^]*verdict: A/);
    assert.equal(run({ cases: pairs(8, "other", "move") }).status, 1);
    assert.equal(run({ cases: [] }).status, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
