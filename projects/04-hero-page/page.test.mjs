// Page checks for combo 04. Run: node --test "projects/04-hero-page/*.test.mjs"
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const file = path.join(import.meta.dirname, 'index.html');
const html = readFileSync(file, 'utf8');

test('lang, title and meta description are set', () => {
  assert.match(html, /<html lang="en">/);
  assert.match(html, /<title>[^<]{10,}<\/title>/);
  assert.match(html, /<meta name="description" content="[^"]{50,}">/);
});

test('exactly one h1', () => assert.equal(html.match(/<h1[\s>]/g).length, 1));

test('reduced motion is honoured and focus is visible', () => {
  assert.match(html, /prefers-reduced-motion:\s*reduce/);
  assert.match(html, /:focus-visible\{outline:3px solid/);
  assert.doesNotMatch(html, /outline:\s*(none|0)\b/);
});

test('brake: under 25 KB, no library, no script at all', () => {
  assert.ok(statSync(file).size < 25 * 1024);
  assert.doesNotMatch(html, /<script/);
});

test('each spoken phrase has a log row of the same colour, in order', () => {
  const colours = re => [...html.matchAll(re)].map(m => m[1]);
  const said = colours(/<mark style="[^"]*background:var\(--(\w+)\)/g);
  assert.equal(said.length, 3);
  assert.deepEqual(colours(/class="row" style="--c:var\(--(\w+)\)/g), said);
});

test('text colour pairs reach 4.5 to 1', () => {
  const vars = Object.fromEntries([...html.matchAll(/--(\w+):(#[0-9a-f]{6})/g)].map(m => [m[1], m[2]]));
  const lum = hex => [1, 3, 5]
    .map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
  for (const [fg, bg] of [['suit', 'blue'], ['pollen', 'blue'], ['ink', 'suit'], ['ink', 'pollen'], ['ink', 'leaf'], ['ink', 'clover']]) {
    const [hi, lo] = [lum(vars[fg]), lum(vars[bg])].sort((a, b) => b - a);
    assert.ok((hi + 0.05) / (lo + 0.05) >= 4.5, `${fg} on ${bg}`);
  }
});
