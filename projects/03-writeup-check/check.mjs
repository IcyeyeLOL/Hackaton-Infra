// Checks a submission write-up: required sections, evidence behind claims, unbacked or mismatched numbers, filler.
// Run: node check.mjs WRITEUP.md [facts.json]     Without files it checks the built-in example
// facts.json is looked for next to the write-up. It names the sections and the claims, each with its evidence.
// Guide: README.md in this folder
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const FILLER = ["delve", "crucial", "seamless", "leverage", "utilize", "cutting-edge", "game-changer",
  "revolutionary", "robust", "in order to", "it is important to note"];

export function check(text, facts, base = import.meta.dirname) {
  const problems = [];
  const lines = text.split(/\r?\n/);
  const headings = lines.filter((l) => l.startsWith("## ")).map((l) => l.slice(3).trim().toLowerCase());
  for (const s of facts.sections)
    if (!headings.includes(s.toLowerCase())) problems.push(`missing section: ${s}`);

  const claims = new Map(facts.claims.map((c) => [c.id, c]));
  lines.forEach((line, i) => {
    const at = `line ${i + 1}`;
    const cited = [...line.matchAll(/\[(c\d+)\]/g)].map((m) => m[1]);
    for (const id of cited) {
      const evidence = claims.get(id)?.evidence;
      if (!evidence) problems.push(`${at}: ${id} has no evidence`);
      else if (!/^https?:\/\//.test(evidence) && !existsSync(path.resolve(base, evidence)))
        problems.push(`${at}: ${id} evidence not found: ${evidence}`);
    }
    if (!cited.length && !line.startsWith("#") && /\d/.test(line.replace(/^\s*\d+\.\s/, "")))
      problems.push(`${at}: number without a claim`);
    if (cited.length) {
      const backed = cited.flatMap((id) => claims.get(id)?.text?.match(/\d+/g) ?? []);
      for (const n of line.replace(/\[c\d+\]/g, "").match(/\d+/g) ?? [])
        if (!backed.includes(n)) problems.push(`${at}: ${n} is not in the cited claim`);
    }
    for (const word of FILLER)
      if (new RegExp(`\\b${word}\\b`, "i").test(line)) problems.push(`${at}: filler "${word}"`);
  });
  return problems;
}

if (process.argv[1] === import.meta.filename) {
  const [file = path.join(import.meta.dirname, "WRITEUP.md"), facts = path.join(path.dirname(file), "facts.json")] = process.argv.slice(2);
  try {
    const problems = check(readFileSync(file, "utf8"), JSON.parse(readFileSync(facts, "utf8")), path.dirname(path.resolve(facts)));
    console.log((problems.join("\n") || "ok: 0 problems") + (process.argv[2] ? "" : "\nThis is the built-in example. For your own: node check.mjs WRITEUP.md [facts.json]"));
    process.exitCode = problems.length ? 1 : 0;
  } catch (error) {
    console.error(`cannot check: ${error.message}`);
    process.exitCode = 2;
  }
}
