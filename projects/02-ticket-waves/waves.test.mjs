import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { parse, waves, longestChain } from "./waves.mjs";

const sample = parse(readFileSync(path.join(import.meta.dirname, "tickets.md"), "utf8"));
const t = (id, blockers = []) => ({ id, title: id, blockers });

test("sample file has 7 tickets", () => {
  assert.equal(sample.length, 7);
});

test("waves hold only tickets whose blockers are done", () => {
  assert.deepEqual(waves(sample).map((w) => w.map((x) => x.id)),
    [["01"], ["02", "06", "07"], ["03"], ["04", "05"]]);
});

test("longest chain", () => {
  assert.deepEqual(longestChain(sample).map((x) => x.id), ["01", "02", "03", "04"]);
});

test("a cycle fails and names the stuck tickets", () => {
  assert.throws(() => waves([t("01"), t("02", ["03"]), t("03", ["02"])]), /cycle among: 02, 03/);
});

test("an unknown blocker fails and names it", () => {
  assert.throws(() => waves([t("01", ["09"])]), /ticket 01 is blocked by unknown ticket "09"/);
});

test("a repeated ticket number fails and names it", () => {
  assert.throws(() => waves([t("01"), t("01")]), /ticket number 01 is used twice/);
});

test("a file with no tickets fails", () => {
  assert.throws(() => parse("# Notes\n"), /no tickets found/);
});

test("the command prints waves and chain, and exits 1 with the message on a cycle", (context) => {
  const dir = mkdtempSync(path.join(tmpdir(), "waves-"));
  context.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, "cycle.md");
  writeFileSync(file, "# 01: A\n\n**Blocked by:** 01\n");
  const run = (...args) => spawnSync(process.execPath,
    [path.join(import.meta.dirname, "waves.mjs"), ...args], { encoding: "utf8" });
  const good = run();
  assert.equal(good.status, 0);
  assert.match(good.stdout, /^wave 1: 01 /);
  assert.match(good.stdout, /longest chain: 01 > 02 > 03 > 04/);
  const bad = run(file);
  assert.equal(bad.status, 1);
  assert.equal(bad.stderr.trim(), "cycle among: 01");
});

test("a ticket with no Blocked by line fails instead of starting at once", () => {
  assert.throws(() => parse("# 01: No edges\n\n**What to build:** x\n"), /ticket 01 has no "Blocked by" line/);
});
