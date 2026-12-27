// Reads the hackathon event notes in the Obsidian vault and says what is due, what is allowed and what to hand in.
// Nothing about a single event lives in this file. A new hackathon is a new note, never a code change.
//
//   node core/events.mjs                 board: every live event, next date first
//   node core/events.mjs plan <words>    one event: its days in the season plan, what may be prepared, what to disclose, what to hand in
//   node core/events.mjs new "<name>"    a blank event note from the template
//   node core/events.mjs ask [words]     every open question as a prompt for a researcher who can open the rules pages
//   node core/events.mjs organisers [words]   what the rules leave out, as a message for the organisers. It sends nothing
//   node core/events.mjs check           finds bad fields, dates that make no sense, old facts, old tool notes, broken links, notes nobody links to,
//                                        code folders that are gone, event names that leaked into the core notes and guides older than their note
//   node core/events.mjs readmes         copies the notes about the examples into the guides that GitHub shows
//
// Where the notes are: "vaults" in core/config.local.json, which stays on this computer, or the environment variable KUNLE_VAULT.
// Without either it shows example-vault, whose events are invented.
import fs from 'node:fs';
import path from 'node:path';
import { outdated } from './readmes.mjs';

const DAY = 86_400_000, ROOT = path.join(import.meta.dirname, '..');
export const FIELDS = {
  status: ['watching', 'entering', 'submitted', 'done', 'skipped'],
  prior_work: ['none', 'generic', 'extend', 'open', 'not-mentioned', 'unknown'],
  ai_tools: ['allowed', 'encouraged', 'judged', 'banned', 'not-mentioned', 'unknown'],
  evidence: ['read', 'second-hand', 'not-found'],
  signup: ['open', 'applied', 'done', 'refused', 'not-needed', 'unknown'],
};
const REQUIRED = ['event', 'status', 'signup', 'rules', 'opens', 'closes', 'where', 'prior_work', 'ai_tools', 'team_max', 'medium', 'criteria', 'submit', 'evidence', 'checked'];

// Frontmatter as Obsidian writes it: "key: value", "key: [a, b]" or a "- item" list under the key.
export function frontmatter(text) {
  const block = text.replace(/^\uFEFF/, '').match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '';
  const clean = (s) => s.trim().replace(/^(["'])(.*)\1$/, '$2');
  const out = {};
  let key;
  for (const line of block.split(/\r?\n/)) {
    const item = line.match(/^\s*-\s+(.*)$/), pair = line.match(/^([\w-]+):\s*(.*)$/);
    if (item && key) (Array.isArray(out[key]) ? out[key] : (out[key] = [])).push(clean(item[1]));
    else if (pair) {
      key = pair[1];
      const v = pair[2].trim();
      out[key] = v.startsWith('[') && v.endsWith(']') ? (v.slice(1, -1).match(/\s*"[^"]*"|\s*'[^']*'|[^,]+/g) ?? []).map(clean).filter(Boolean) : clean(v);
    }
  }
  return out;
}

// What a clock in that zone shows (this computer's zone if none is given), written as if it were UTC.
const wall = (ms, timeZone) => Date.parse(`${new Date(ms).toLocaleString('sv-SE', { timeZone }).replace(' ', 'T')}Z`);

// "2027-03-31 17:00 America/New_York" to a moment in time. The zone name carries summer time, a fixed offset would not.
export function moment(text) {
  const m = String(text).match(/^(\d{4}-\d{2}-\d{2})(?:[ T](\d{2}:\d{2})(?:\s+(\S+))?)?$/);
  if (!m) return null;
  const [, day, time, zone] = m;
  const guess = Date.parse(`${day}T${time ?? '00:00'}:00Z`);
  if (Number.isNaN(guess) || new Date(guess).toISOString().slice(0, 10) !== day || (time && !zone)) return null;
  if (!time || zone === 'UTC') return { at: new Date(guess), exact: Boolean(time) };
  try {
    // Try the offsets in force a day before and a day after. An hour that happens twice has two answers: a deadline means the earlier one.
    const hits = [-DAY, DAY].map((step) => guess - (wall(guess + step, zone) - (guess + step))).filter((at) => wall(at, zone) === guess);
    return hits.length ? { at: new Date(Math.min(...hits)), exact: true } : null;
  } catch { return null; }
}

const list = (v) => (Array.isArray(v) ? v : v ? [v] : []);
// Two kinds of open question. "unknown": nobody has read it yet, a researcher can. "not-mentioned": the rules were read and say nothing, so only the organisers know.
const questions = (e, word, extra) => [...new Set([...Object.keys(e).filter((k) => k !== 'signup' && list(e[k]).includes(word)), ...list(extra)])];
const unknowns = (e) => questions(e, 'unknown', e.unverified), silent = (e) => questions(e, 'not-mentioned', e.ask_organisers);
const dates = (e) => [['opens', e.opens], ['closes', e.closes], ...list(e.checkpoints).map((c) => c.split('|').map((s) => s.trim()).reverse())]
  .map(([what, when]) => ({ what, when, ...moment(when) })).filter((d) => d.at).sort((a, b) => a.at - b.at);

// A note as text. "<in 3 days>" becomes that date: the invented events count from today, so they never get old.
const readNote = (file) => fs.readFileSync(file, 'utf8').replace(/<in (\d+) days?>/g, (_, n) => { const d = new Date(); d.setDate(d.getDate() + Number(n)); return d.toLocaleDateString('sv-SE'); });

export function load(dir) {
  return fs.readdirSync(dir).filter((f) => f.endsWith('.md') && !/template/i.test(f)).map((file) => ({ file, ...frontmatter(readNote(path.join(dir, file))) })).filter((e) => e.event);
}

// Whole days on this computer's calendar. A date without an hour counts as that whole day, wherever the organiser is.
const daysTo = (d, now) => Math.floor((d.exact ? wall(+d.at) : +d.at) / DAY) - Math.floor(wall(+now) / DAY);
const isPast = (d, now) => (d.exact ? d.at < now : now - d.at >= 1.5 * DAY);
const left = (d, now) => { const n = daysTo(d, now); return isPast(d, now) ? 'past' : n <= 0 ? 'today' : n === 1 ? 'tomorrow' : `${n} days`; };
// Without an hour a deadline means: be ready the day before. A start, or something that has to last until a day, does not.
const show = (d) => (d.exact ? d.at.toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' }) : `${d.when} (hour not confirmed${/^opens$|\buntil\b/.test(d.what) ? '' : ', be ready the day before'})`);

// Next date first, events with no date ahead last. The board and the questions share this order.
const soonest = (events, now) => events.map((e) => ({ e, next: dates(e).find((d) => !isPast(d, now)) })).sort((a, b) => (a.next?.at ?? Infinity) - (b.next?.at ?? Infinity));

export function board(events, now = new Date()) {
  const rows = soonest(events.filter((e) => !['done', 'skipped'].includes(e.status)), now), gap = `\n${' '.repeat(15)}`;
  return rows.map(({ e, next }) => `${(next ? left(next, now) : dates(e).length ? 'no date ahead' : 'no date yet').padEnd(14)} ${e.event} [${e.status}]${gap}${next ? `${next.what}: ${show(next)}` : idle(e)}`
    + (e.status === 'submitted' ? '' : `${gap}earlier code: ${e.prior_work} | AI tools: ${e.ai_tools} | not confirmed: ${unknowns(e).length + silent(e).length}${todo(e, now).map((s) => gap + s).join('')}`)).join('\n') || 'No live events. Make one with: node core/events.mjs new "<name>"';
}
// What to do about an event without a date ahead.
const idle = (e) => (!dates(e).length ? 'only announced so far, look for the rules page now and then' : e.status === 'submitted' ? 'handed in and nothing more is owed: write the result into the note and set status to done' : 'set status to submitted, done or skipped');
// What a person still has to do or wait for, apart from building.
const todo = (e, now) => [
  { open: 'sign-up: not done yet', applied: 'sign-up: applied, waiting to hear', refused: 'sign-up: refused, set status to skipped', unknown: 'sign-up: not known, ask whoever enters' }[e.signup],
  moment(e.asked) && `asked the organisers on ${e.asked}, ${-daysTo(moment(e.asked), now)} days ago`,
].filter(Boolean);

// The only rule table. It speaks about kinds of work and never about an event. Unknown and not mentioned count as no.
export function allowed(prior_work, started) {
  const may = { generic: 1, extend: 2, open: 2 }[prior_work] ?? 0;
  return {
    process: 'yes, always (checklists, prompts, skills, practice runs)',
    generic: started ? 'yes, the window is open' : may >= 1 ? 'yes (starter, deploy script, helpers), keep it empty of this entry\'s features' : 'only after the start',
    product: started ? 'yes, the window is open' : may === 2 ? 'yes, but only what changes after the start counts, and you must explain the change' : 'only after the start',
  };
}

const links = (text, file) => new RegExp(`${path.basename(file.replaceAll('\\', '/'), '.md')}(\\\\?\\||#|\\]\\])`).test(text);

// What a season note says about one event: its days in the order, and the decisions that are still open. A line counts if it links to the event note or gives its name.
export function season(e, text) {
  const names = [e.event, ...list(e.also_called)].map((n) => n.toLowerCase());
  const about = (line) => links(line, e.file) || names.some((n) => line.toLowerCase().includes(n));
  const plain = (s) => s.replace(/\[\[[^\]|]*\|([^\]]*)\]\]/g, '$1').replaceAll('**', '').trim();
  return text.split(/^## /m).slice(1).flatMap((part) => {
    const [title, ...rest] = part.split(/\r?\n/);
    if (!/^(Order|Decisions)/.test(title)) return [];
    let head;
    const lines = rest.flatMap((line) => {
      if (!line.startsWith('|')) { head = undefined; return about(line) ? [plain(line).replace(/^(-|\d+\.)\s+/, '')] : []; }
      const cells = plain(line).split('|').slice(1, -1).map((c) => c.trim());
      if (!head) { head = cells; return []; }
      return about(line) ? [cells.flatMap((c, i) => (c ? `${head[i]}: ${c}` : [])).join('; ')] : [];
    });
    return lines.length ? [{ title: title.trim(), lines }] : [];
  });
}

export function plan(e, now = new Date(), combos = [], notes = []) {
  const [open, close] = [moment(e.opens), moment(e.closes)];
  const started = open ? isPast(open, now) : false, over = close ? isPast(close, now) : false;
  const a = allowed(e.prior_work, started), bullets = (title, items) => (items.length ? `\n${title}\n${items.map((i) => `  - ${i}`).join('\n')}` : '');
  const fit = combos.filter((c) => list(c.medium).some((m) => m === 'any' || list(e.medium).includes(m)));
  const own = fit.filter((c) => !list(c.medium).includes('any'));
  return `${e.event} [${e.status}], ${over ? 'closed' : started ? 'open now' : 'not started'}${e.where && e.where !== 'unknown' ? `, ${e.where}` : ''}${e.evidence === 'not-found' ? ', nobody has read the rules yet' : e.checked ? `, facts checked ${e.checked} (${e.evidence})` : ''}`
    + bullets('Still to do or to wait for', todo(e, now))
    + bullets('Dates (your local time)', dates(e).map((d) => `${left(d, now)}: ${d.what}, ${show(d)}`))
    + notes.map((n) => bullets(`Season note, ${n.title}`, n.lines)).join('')
    + bullets('What you may do now', over ? ['nothing more for this entry, the window has closed'] : Object.entries(a).map(([k, v]) => `${k}: ${v}`))
    + bullets('AI tools', [{ allowed: 'allowed', encouraged: 'encouraged, list what you used', judged: 'judged, keep the process log from the first hour', banned: 'banned, do not use this kit', 'not-mentioned': 'not mentioned in the rules, neither a yes nor a no: a person decides, and the submission names the tools', unknown: 'unknown, ask the organisers before you rely on them' }[e.ai_tools] ?? e.ai_tools])
    + bullets('Say so in the submission', list(e.disclose)) + bullets('Pass or fail first', list(e.needs)) + bullets('How it is scored', list(e.criteria)) + bullets('Hand in', list(e.submit).map((s) => `[ ] ${s}`))
    + bullets('Not confirmed, treat as not allowed', unknowns(e)) + bullets('The rules do not say, ask the organisers or let a person decide', silent(e).map(plainly))
    + bullets(`Combos made for ${list(e.medium).join(', ')}`, own.map((c) => c.title)) + (fit.length ? `\n\n${fit.length - own.length} more combos fit any event, see projects/README.md.` : '');
}

const QUESTIONS = {
  rules: 'What is the link to the full rules?', opens: 'On which day and hour (with time zone) may building start?', closes: 'On which day and hour (with time zone) do submissions close?',
  prior_work: 'May code, templates or boilerplate from before the start be used, and must they be disclosed? Quote the sentence.', ai_tools: 'Are AI coding tools allowed, and must their use be disclosed? Quote the sentence.',
  where: 'Is it online or in person? If in person: where, and does somebody have to be there to win?', team_max: 'How many people may a team have?', medium: 'What kind of thing must be built?', criteria: 'What are the judging criteria and their weights?', submit: 'What exactly must be handed in, with the limits (video length, public repository, live link)?', prizes: 'What are the prizes?',
};

const plainly = (q) => (QUESTIONS[q] ?? q).replace(' Quote the sentence.', '');
const link = (e) => list(e.rules).find((r) => r !== 'unknown');
const numbered = (items) => items.map((q, i) => `${i + 1}. ${q}`).join('\n');
const waiting = (events, now, kind) => soonest(events.filter((e) => ['watching', 'entering'].includes(e.status) && kind(e).length && !(moment(e.closes) && isPast(moment(e.closes), now))), now).map(({ e }) => e);

export function ask(events, now = new Date()) {
  const open = waiting(events, now, unknowns);
  if (!open.length) return 'No open questions.';
  return `Today is ${new Date(now).toLocaleDateString('sv-SE')}. Below are open questions about hackathons I am entering. Turn web search on, open the links and answer in one Markdown document with the same headings and numbers.

- The most urgent event comes first. If you cannot finish, do the first ones well.
- Mark every answer [read] (you opened the page: give the link and quote the sentence), [second-hand] (a snippet, article or listing) or [not found].
- The rules page often leaves things out. Before you write [not found], try the main, dates, FAQ, resources, forum and updates pages of the event, and the documents they link to.
- Never guess. If two pages disagree, quote both.
- If a page does not open for you, say which one, and I will paste its text.

${open.map((e) => `## ${e.event}\n\n${link(e) ?? 'No rules page is known yet. Find the official page first.'}\n\n${numbered(unknowns(e).map((q) => QUESTIONS[q] ?? q))}`).join('\n\n')}`;
}

export function organisers(events, now = new Date()) {
  const open = waiting(events, now, silent);
  return open.map((e) => `## ${e.event}\n\n${moment(e.asked) ? `(Sent to them on ${e.asked}, ${-daysTo(moment(e.asked), now)} days ago. Send it again only if nobody answered.)\n\n` : ''}${link(e) ?? ''}\n\nHi, I am entering ${e.event} and could not find this in the rules:\n\n${numbered(silent(e).map(plainly))}\n\nThank you!`).join('\n\n') || 'Nothing to ask the organisers.';
}

// A name counts as a whole word. A single plain word counts only as it is written, or an event called Vision would make every "vision" a leak.
const named = (n) => new RegExp(`(?<![\\p{L}\\p{N}])${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, /[^\p{L}\p{N}]/u.test(n) ? 'iu' : 'u');

export function check(events, neutral, now = new Date(), { eventDays = 30, toolDays = 90 } = {}) {
  const bad = [], age = (day) => Math.floor((now - Date.parse(day)) / DAY);
  for (const e of events) {
    for (const k of REQUIRED) if (e[k] === undefined || e[k] === '' || (Array.isArray(e[k]) && !e[k].length)) bad.push(`${e.file}: ${k} is empty, write unknown if you do not know it`);
    for (const [k, ok] of Object.entries(FIELDS)) if (e[k] && !ok.includes(e[k])) bad.push(`${e.file}: ${k} is "${e[k]}", use one of ${ok.join(', ')}`);
    for (const [k, v] of [['opens', e.opens], ['closes', e.closes], ['asked', e.asked], ...list(e.checkpoints).map((c) => ['checkpoints', c.split('|')[0].trim()])]) if (v && v !== 'unknown' && !list(v).every((x) => moment(x))) bad.push(`${e.file}: ${k} "${v}" is not a date like 2029-05-01 17:00 America/New_York`);
    const close = moment(e.closes), start = moment(e.opens);
    const days = close && start ? (close.at - start.at) / DAY : 0;
    if (days < 0 || days > 366) bad.push(`${e.file}: closes ${Math.round(days)} days after it opens, is the year right?`);
    // A date hidden in a sentence never reaches the board, for example how long a site has to stay up after the end.
    const known = dates(e).map((d) => d.when.slice(0, 10));
    for (const k of ['submit', 'needs']) for (const day of new Set(list(e[k]).join(' ').match(/\b\d{4}-\d{2}-\d{2}\b/g) ?? [])) if (!known.includes(day)) bad.push(`${e.file}: ${k} names ${day}, add it to checkpoints so the board shows it`);
    // Far away means asked less often: facts may be as old as half the time that is left.
    const limit = Math.max(eventDays, start ? (start.at - now) / DAY / 2 : 0);
    if (['watching', 'entering'].includes(e.status) && (!close || close.at > now) && !(age(e.checked) <= limit)) bad.push(`${e.file}: facts are ${age(e.checked)} days old, read the rules page again`);
  }
  for (const { file, text } of neutral) {
    const { checked } = frontmatter(text);
    if (checked && !(age(checked) <= toolDays)) bad.push(`${file}: checked ${age(checked)} days ago, look at versions, prices and licences again`);
    for (const e of events) {
      const name = [e.event, ...list(e.also_called)].find((n) => named(n).test(text));
      if (name) bad.push(`${file}: names the event "${name}", move that fact to its event note`);
    }
  }
  return bad;
}

// Every note has to be reachable: from the index, and an event also from a season note.
export function unlinked(notes) {
  const index = notes.find((n) => /^[^\\/]*-Index\.md$/.test(n.file)), seasons = notes.filter((n) => /^Seasons[\\/]/.test(n.file));
  return notes.filter((n) => n !== index).flatMap(({ file }) => [
    index && !links(index.text, file) && `${file}: not in ${index.file}`,
    seasons.length && /^Events[\\/]/.test(file) && !/template/i.test(file) && !seasons.some((s) => links(s.text, file)) && `${file}: no season note links to it`,
  ].filter(Boolean));
}

// The notes themselves: every link leads somewhere, tables hold together, the header is complete, and code they describe is there.
// "exists" says whether the vault has a note, "code" whether the code folder has a folder.
export function untidy(notes, exists, code = () => true) {
  return notes.flatMap(({ file, text }) => {
    const head = frontmatter(text), bad = ['title', 'read_when', 'updated'].filter((k) => !head[k]).map((k) => `${file}: no ${k} in the header`);
    if (!/^## Related/m.test(text)) bad.push(`${file}: no part called Related at the end`);
    if (/[\u2013-\u2015]/.test(text)) bad.push(`${file}: has a long dash`);
    for (const folder of new Set(text.match(/\bprojects\/[\w-]+/g) ?? [])) if (!code(folder)) bad.push(`${file}: describes ${folder}, which is not in the code folder`);
    for (const line of text.replace(/^(`{3,})[\s\S]*?^\1/gm, '').replace(/`[^`\n]*`/g, '').split(/\r?\n/)) for (const [, inner] of line.matchAll(/\[\[([^\]]+)\]\]/g)) {
      const target = inner.split(/\\?\||#/)[0].trim();
      if (target && !exists(target)) bad.push(`${file}: link to ${target}, which does not exist`);
      if (line.startsWith('|') && /(?<!\\)\|/.test(inner)) bad.push(`${file}: write \\| in the link to ${target}, a plain | breaks the table`);
    }
    return bad;
  });
}

export function blank(name, template, today) {
  name = name.replaceAll('"', "'");
  const plain = name.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').replace(/[^\p{L}\p{M}\p{N}\s_-]/gu, '').trim().replace(/[\s_]+/g, '-');
  if (!plain) throw new Error(`"${name}" has no letter or number to name a file with`);
  const file = `Event-${plain}.md`;
  return { file, text: template.replace(/<!-- guide -->[\s\S]*?<!-- \/guide -->\r?\n*/g, '').replaceAll('<event name>', name).replaceAll('<today>', today) };
}

const settings = (name) => {
  const file = path.join(import.meta.dirname, name);
  if (!fs.existsSync(file)) return {};
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { throw new Error(`core/${name} is not valid JSON, write paths with / and not with \\`); }
};

// The first vault in the settings that exists. The settings of this computer win over the shared ones, and if KUNLE_VAULT is set only that one counts:
// a wrong path is an error. It never leads to another vault, and never quietly to the example.
function section() {
  const cfg = { ...settings('config.json'), ...settings('config.local.json') };
  const vault = [process.env.KUNLE_VAULT || cfg.vaults].flat().map((v) => path.resolve(ROOT, v)).find((v) => fs.existsSync(path.join(v, cfg.section)));
  return { cfg, vault, home: vault && path.join(vault, cfg.section), example: vault === path.join(ROOT, 'example-vault') };
}

// A vault without combo notes still gets the examples of this folder, from the list in projects/README.md.
const examples = () => {
  const file = path.join(ROOT, 'projects/README.md'), text = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  return [...text.matchAll(/^\| (\d\d) \| \[([^\]]+)\].*\| ([^|]+) \| \d+ \|\r?$/gm)].map(([, n, name, medium]) => ({ title: `${n} ${name}`, medium: medium.split(',').map((m) => m.trim()) }));
};

function main([cmd = 'board', ...rest]) {
  let place;
  try { place = section(); } catch (e) { return fail(e.message); }
  const { cfg, vault, home, example } = place;
  if (!home) return fail(`No vault with ${cfg.section} found. Write its path into core/config.local.json, see example-vault/README.md, or set KUNLE_VAULT.`);
  const dir = path.join(home, 'Events'), events = load(dir);
  const problems = () => {
    const notes = fs.readdirSync(home, { recursive: true }).map(String).filter((f) => f.endsWith('.md')).map((file) => ({ file, text: readNote(path.join(home, file)) }));
    return [...check(events, notes.filter((n) => !/^(Events|Seasons)[\\/]|^[^\\/]*-Index\.md$/.test(n.file)), new Date(), cfg.recheck), ...unlinked(notes), ...untidy(notes, (target) => [target, `${target}.md`].some((f) => fs.existsSync(path.join(vault, f))) || notes.some((n) => path.basename(n.file, '.md') === target),
      (folder) => fs.existsSync(path.join(ROOT, folder))), ...outdated(home, ROOT).map((o) => `${o.file}: does not say what its note says, run: node core/events.mjs readmes`)];
  };
  if (cmd === 'board') {
    const n = problems().length, start = path.join(home, 'Hackathon-START-HERE.md');
    return console.log(board(events) + (n ? `\n\n${n} things need attention, see: node core/events.mjs check` : '') + (example ? '\n\nThese events are invented. To see your own: example-vault/README.md' : '') + (fs.existsSync(start) ? `\n\nRead first: ${start}` : ''));
  }
  const words = rest.join(' ').toLowerCase(), hits = events.filter((e) => words && [e.event, ...list(e.also_called)].some((n) => n.toLowerCase().includes(words)));
  if (cmd === 'ask' || cmd === 'organisers') return words && !hits.length ? fail(`No event is called "${words}"`) : console.log((cmd === 'ask' ? ask : organisers)(words ? hits : events));
  if (cmd === 'plan') {
    if (hits.length !== 1) return fail(`"${words}" fits ${hits.length} events. Known: ${events.map((e) => e.event).join(', ')}`);
    const texts = (folder) => (fs.existsSync(path.join(home, folder)) ? fs.readdirSync(path.join(home, folder)).sort().map((f) => readNote(path.join(home, folder, f))) : []);
    const newest = texts('Seasons').findLast((t) => links(t, hits[0].file)) ?? '';
    const combos = texts('Skill-Combos').map(frontmatter);
    return console.log(plan(hits[0], new Date(), combos.length ? combos : examples(), season(hits[0], newest)));
  }
  if (cmd === 'new') {
    if (!rest.length) return fail('Give the event a name: node core/events.mjs new "<name>"');
    const { file, text } = blank(rest.join(' '), fs.readFileSync(path.join(dir, 'Event-Template.md'), 'utf8'), new Date().toLocaleDateString('sv-SE'));
    fs.writeFileSync(path.join(dir, file), text, { flag: 'wx' });
    return console.log(`Made ${path.join(dir, file)}\nFill it from the rules page, link it in the season note and the index, then run: node core/events.mjs check`);
  }
  if (cmd === 'check') {
    const bad = problems();
    return bad.length ? fail(bad.join('\n')) : console.log(`${events.length} events and all core notes are fine`);
  }
  if (cmd === 'readmes') {
    const old = outdated(home, ROOT);
    for (const { file, text } of old) fs.writeFileSync(path.join(ROOT, file), text);
    return console.log(old.map((o) => `wrote ${o.file}`).join('\n') || 'Nothing to copy, the guides say what the notes say.');
  }
  fail(`Unknown command "${cmd}". Use board, plan, new, ask, organisers, check or readmes.`);
}
function fail(message) { console.error(message); process.exitCode = 1; }
if (process.argv[1] && import.meta.filename === path.resolve(process.argv[1])) main(process.argv.slice(2));
