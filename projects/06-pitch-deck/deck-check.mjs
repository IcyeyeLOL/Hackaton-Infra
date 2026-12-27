// Combo 06 gate for deck.html: visible words per slide, talk time from the notes, filler words.
// Run: node deck-check.mjs deck.html [minutes]     Without a file it checks the built-in example. The limit is 3 minutes if you give none
import { readFileSync } from 'node:fs';
import path from 'node:path';

const FILLER = ['just', 'really', 'very', 'basically', 'actually', 'simply', 'seamless', 'leverage', 'revolutionary', 'powerful', 'robust'];
const words = html => html.replace(/<[^>]+>/g, ' ').match(/[A-Za-z0-9][A-Za-z0-9'-]*/g) ?? [];

export function check(html, max = 3) {
  const slides = [...html.matchAll(/<section class="slide[^"]*">([\s\S]*?)<\/section>/g)].map(([, body], i) => {
    const notes = body.match(/<aside class="notes">([\s\S]*?)<\/aside>/)?.[1] ?? '';
    return { n: i + 1, visible: words(body.replace(/<aside[\s\S]*?<\/aside>/g, ' ')).length, notes: words(notes).length,
      filler: words(body).map(w => w.toLowerCase()).filter(w => FILLER.includes(w)) };
  });
  const minutes = slides.reduce((sum, s) => sum + s.notes, 0) / 140;
  const problems = slides.flatMap(s => [
    s.visible > 30 && `slide ${s.n}: ${s.visible} visible words (max 30)`,
    !s.notes && `slide ${s.n}: no speaker notes`,
    s.filler.length && `slide ${s.n}: filler "${s.filler.join(', ')}"`,
  ].filter(Boolean));
  if (!slides.length) problems.push('no slides found');
  if (minutes > max) problems.push(`talk is ${minutes.toFixed(1)} minutes (max ${max})`);
  return { slides, minutes, problems };
}

if (process.argv[1] === import.meta.filename) {
  const [file = path.join(import.meta.dirname, 'deck.html'), max] = process.argv.slice(2);
  const { slides, minutes, problems } = check(readFileSync(file, 'utf8'), max && Number(max));
  console.table(slides.map(({ n, visible, notes }) => ({ slide: n, visible, notes })));
  console.log(`talk: ${minutes.toFixed(2)} min`);
  for (const p of problems) console.log(p);
  if (!process.argv[2]) console.log('This is the built-in example. For your own: node deck-check.mjs deck.html [minutes]');
  process.exitCode = problems.length ? 1 : 0;
}
