import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { judge } from "./judge.mjs";

const page = (f) => judge(readFileSync(path.join(import.meta.dirname, f), "utf8"));
const failed = (result) => Object.keys(result).filter((k) => !result[k]);

test("before.html fails the faults it was given", () => {
  const names = failed(page("before.html"));
  assert.ok(names.length >= 4, names.join());
  for (const n of ["lang", "one-h1", "inputs-labelled", "controls-named"]) assert.ok(names.includes(n), n);
});

test("after.html passes all 8", () => {
  const result = page("after.html");
  assert.equal(Object.keys(result).length, 8);
  assert.deepEqual(failed(result), []);
});

test("input buttons need a name of their own", () => {
  const ok = (html) => judge(html)["controls-named"];
  assert.equal(ok('<input type="button">'), false);
  assert.equal(ok('<input type="image" src="x">'), false);
  assert.equal(ok('<input type="button" value="Join"><input type="submit">'), true);
});

test("the command exits 1 for a failing page and 0 for a passing one", () => {
  const run = (f) => spawnSync(process.execPath, [path.join(import.meta.dirname, "judge.mjs"), path.join(import.meta.dirname, f)]);
  assert.equal(run("before.html").status, 1);
  assert.equal(run("after.html").status, 0);
});

test("a wrapping label and an image-only link with alt count as named", () => {
  const result = judge('<label>Name <input></label><a href="/"><img src="x" alt="Home"></a>');
  assert.equal(result["inputs-labelled"], true);
  assert.equal(result["controls-named"], true);
});
