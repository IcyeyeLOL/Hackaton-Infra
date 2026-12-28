// Lists motion faults in the <style> blocks of a page, with name and line number. Exit code 1 when it finds any.
// Run: node projects/26-motion-check/check.mjs [page.html ...]   (no page: faulty.html, then page.html)
// Guide: README.md in this folder
import { readFileSync } from 'node:fs';
import path from 'node:path';

const LAYOUT = /^((min-|max-)?(width|height)|(margin|padding|inset)(-.+)?|top|left|right|bottom|border(-.+)?-width|(row-|column-)?gap|font-size|flex-basis)$/;
const MOVES = /^(all|transform|translate|scale|rotate)$/;
const NOT_A_NAME = /^([\d.+-].*|ease(-in|-out|-in-out)?|linear|step-start|step-end|allow-discrete|normal|(cubic-bezier|steps|linear|var|calc)\(.*)$/;

// shortcut: reads <style> only, does not resolve var() and takes one reduced-motion query as covering the page.
// Upgrade to a CSS parser and computed styles when pages link stylesheets or animate from JS.
function declarations(html) {
  const found = [];
  for (const style of html.matchAll(/(<style[^>]*>)([\s\S]*?)<\/style>/gi)) {
    const css = style[2].replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));
    const first = html.slice(0, style.index + style[1].length).split('\n').length;
    const stack = [];
    let start = 0;
    for (const { 0: mark, index } of css.matchAll(/"[^"]*"|'[^']*'|[{};]/g)) {
      if (mark.length > 1) continue;
      const text = css.slice(start, index);
      const line = first + css.slice(0, start + text.search(/\S|$/)).split('\n').length - 1;
      if (mark === '{') stack.push({ prelude: text.trim(), line });
      else {
        const [, prop, value] = text.match(/^\s*([-\w]+)\s*:([\s\S]*)$/) ?? [];
        if (prop) found.push({ prop: prop.toLowerCase(), value: value.trim().toLowerCase(), line, stack: [...stack] });
        if (mark === '}') stack.pop();
      }
      start = index + 1;
    }
  }
  return found;
}

export function check(html) {
  const lines = html.split('\n');
  const all = declarations(html);
  const faults = new Map();
  const add = (name, line) => faults.set(`${line} ${name}`, { name, line });
  const guarded = /@media[^{]*prefers-reduced-motion/.test(html);
  for (const { prop, value, line, stack } of all) {
    const keyframes = stack.some((s) => s.prelude.startsWith('@keyframes') || s.prelude.startsWith('@-webkit-keyframes'));
    for (const s of stack) {
      const hoverQuery = stack.some((q) => /^@media(?!.*\bnot\b).*\(\s*hover\s*:\s*hover\s*\)/.test(q.prelude));
      if (s.prelude.includes(':hover') && !hoverQuery) add('hover-on-touch', s.line);
    }
    // Split on the commas between transitions, not the ones inside cubic-bezier().
    const parts = value.replace(/\s*!important/, '').split(/,(?![^(]*\))/).map((p) => p.trim().split(/\s+(?![^(]*\))/));
    const names = prop === 'transition' ? parts.map((p) => p.find((t) => !NOT_A_NAME.test(t)) ?? 'all')
      : prop === 'transition-property' ? parts.map((p) => p[0]) : [];
    if (names.includes('all')) add('transition-all', line);
    if (/scale(3d)?\(\s*0*\.?0+\s*[,)]/.test(value) || (prop === 'scale' && /^0*\.?0+(\s|$)/.test(value))) add('from-nothing', line);
    if (/^(transition|animation|--)/.test(prop) && /(^|[\s,])ease-in($|[\s,;!])/.test(value)) add('ease-in', line);
    if (names.some((n) => LAYOUT.test(n)) || (keyframes && LAYOUT.test(prop))) add('moves-layout', line);
    if (prop === 'transition' || prop === 'transition-duration') {
      // In the shorthand the first time is the duration and the second is the delay.
      const slow = parts.some((p) => {
        const time = p.map((t) => t.match(/^(\d*\.?\d+)(m?s)$/)).find(Boolean);
        return time && time[1] * (time[2] === 's' ? 1000 : 1) > 300;
      });
      if (slow && !`${lines[line - 2] ?? ''}${lines[line - 1]}`.includes('slow on purpose')) add('too-slow', line);
    }
    const moving = names.some((n) => MOVES.test(n) || LAYOUT.test(n)) || (keyframes && (MOVES.test(prop) || LAYOUT.test(prop)));
    if (moving && !guarded) add('no-reduced-motion', line);
    if (prop === 'will-change' && /\ball\b/.test(value)) add('will-change-all', line);
  }
  return [...faults.values()].sort((a, b) => a.line - b.line);
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const given = process.argv.slice(2);
  const pages = given.length ? given : ['faulty.html', 'page.html'].map((f) => path.relative('.', path.join(import.meta.dirname, f)));
  for (const page of pages) {
    const faults = check(readFileSync(page, 'utf8'));
    const shown = page.replaceAll('\\', '/');
    for (const { name, line } of faults) console.log(`${shown}:${line} ${name}`);
    console.log(`${shown}: ${faults.length} fault(s)`);
    if (faults.length) process.exitCode = 1;
  }
}
