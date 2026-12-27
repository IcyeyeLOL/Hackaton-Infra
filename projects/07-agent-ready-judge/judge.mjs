// Scores a static HTML page on 8 checks that help screen readers and browser agents.
// Run from the repo root: node projects/07-agent-ready-judge/judge.mjs [page.html ...]
// With no arguments it judges before.html and after.html. Exit code 1 when a page fails.
// Regex based: fine for your own small pages, not an HTML parser and not a WCAG audit.
// Guide: README.md in this folder
import { readFileSync } from "node:fs";
import path from "node:path";

const tags = (html, name) => html.match(new RegExp(`<${name}\\b[^>]*>`, "gi")) ?? [];
const attr = (tag, name) => tag.match(new RegExp(`\\s${name}\\s*=\\s*["']([^"']*)["']`, "i"))?.[1];
const elements = (html, name) =>
  [...html.matchAll(new RegExp(`(<${name}\\b[^>]*>)([\\s\\S]*?)</${name}>`, "gi"))].map((m) => ({ open: m[1], inner: m[2] }));
const text = (inner) =>
  inner.replace(/<img\b[^>]*\salt="([^"]*)"[^>]*>/gi, "$1").replace(/<[^>]*>/g, "").trim();
const named = (el) => Boolean(attr(el.open, "aria-label")?.trim() || attr(el.open, "aria-labelledby") || text(el.inner));
// submit and reset inputs get a name from the browser; button and image inputs do not
const namedInput = (tag) => {
  const type = attr(tag, "type")?.toLowerCase();
  const own = type === "button" ? "value" : type === "image" ? "alt" : null;
  return !own || Boolean(attr(tag, own)?.trim() || attr(tag, "aria-label")?.trim() || attr(tag, "aria-labelledby"));
};

export function judge(source) {
  const html = source.replace(/<!--[\s\S]*?-->|<(script|style)\b[\s\S]*?<\/\1>/gi, "");
  const labelFor = new Set(tags(html, "label").map((t) => attr(t, "for")));
  const wrapped = elements(html, "label").map((l) => l.inner).join("");
  const fields = ["input", "select", "textarea"].flatMap((n) => tags(html, n))
    .filter((t) => !/^(hidden|submit|button|reset|image)$/i.test(attr(t, "type") ?? ""));
  const links = elements(html, "a");
  const buttons = elements(html, "button");
  return {
    lang: Boolean(attr(tags(html, "html")[0] ?? "", "lang")),
    "title-and-description": elements(html, "title").some((t) => text(t.inner)) &&
      tags(html, "meta").some((t) => attr(t, "name") === "description" && attr(t, "content")),
    "one-h1": tags(html, "h1").length === 1,
    "main-landmark": tags(html, "main").length === 1,
    "inputs-labelled": fields.every((t) =>
      attr(t, "aria-label") || attr(t, "aria-labelledby") || wrapped.includes(t) ||
      (attr(t, "id") && labelFor.has(attr(t, "id")))),
    "controls-named": [...links, ...buttons].every(named) && tags(html, "input").every(namedInput),
    "images-alt": tags(html, "img").every((t) => /\salt\s*=/i.test(t)),
    "no-click-here": links.every((l) => !/^(click )?here$/i.test(text(l.inner))),
  };
}

if (process.argv[1] === import.meta.filename) {
  const files = process.argv.slice(2);
  for (const file of files.length ? files : ["before.html", "after.html"].map((f) => path.join(import.meta.dirname, f))) {
    const result = Object.entries(judge(readFileSync(file, "utf8")));
    console.log(`${path.basename(file)}: ${result.filter(([, ok]) => ok).length}/${result.length}`);
    for (const [name, ok] of result) if (!ok) console.log(`  fail: ${name}`);
    if (!result.every(([, ok]) => ok)) process.exitCode = 1;
  }
}
