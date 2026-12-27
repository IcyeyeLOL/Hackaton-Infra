import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { allowed, ask, blank, board, check, frontmatter, load, moment, organisers, plan, season, unlinked, untidy } from './events.mjs';

// An event nobody has planned for: a year far ahead, a medium that is in no list, a rule set of its own.
const future = `---
title: "Event: Tidewater Robotics Jam"
read_when: "working on Tidewater Robotics Jam"
updated: 2029-04-01
event: Tidewater Robotics Jam
also_called: [Tidewater Jam]
status: entering
signup: done
rules: https://example.org/rules
opens: 2029-04-06 18:00 Europe/Berlin
closes: 2029-04-08 12:00 Europe/Berlin
where: "Kiel, in person"
checkpoints:
  - 2029-04-07 09:00 Europe/Berlin | idea form
  - 2029-04-10 | winners named
prior_work: generic
ai_tools: judged
disclose: ["starter code, with a link"]
team_max: 3
medium: [underwater-robotics]
needs: ["runs on the loaned robot"]
criteria: ["Robot finishes the course 60", "Story 40"]
submit: [public repo, "video, 90 seconds"]
evidence: read
checked: 2029-04-01
---
# Event

## Related
`;
const note = (text, extra = {}) => ({ file: 'Event-X.md', ...frontmatter(text), ...extra });
const now = new Date('2029-04-05T12:00:00Z');

test('a future event needs a note and no code change', () => {
  const e = note(future);
  assert.match(board([e], now), /(tomorrow|2 days)\s+Tidewater Robotics Jam \[entering\]/);
  const text = plan(e, now, [{ title: 'Combo 99', medium: ['underwater-robotics'] }, { title: 'Combo 01', medium: ['any'] }, { title: 'Combo 10', medium: ['voice'] }]);
  for (const part of [/not started, Kiel, in person, facts checked/, /generic: yes/, /product: only after the start/, /judged, keep the process log/, /starter code, with a link/, /runs on the loaned robot/, /Robot finishes the course 60/, /\[ \] video, 90 seconds/, /Combo 99/, /1 more combos fit any event/]) assert.match(text, part);
  assert.doesNotMatch(text, /Combo 10/);
  assert.deepEqual(check([e], [], now), []);
});

test('the script names no real event and no known medium', () => {
  const code = fs.readFileSync(path.join(import.meta.dirname, 'events.mjs'), 'utf8').toLowerCase();
  for (const word of ['twilio', 'devpost', 'pico', 'speed demon', 'voice', 'webxr']) assert.ok(!code.includes(word), word);
});

test('frontmatter reads what Obsidian writes: lists in both forms, quotes, colons, Windows line ends', () => {
  const f = frontmatter('---\r\nurl: https://a.example/x?y=1\r\ntags:\r\n  - one\r\n  - "two, three"\r\nmedium: [voice, "agentic, web"]\r\nempty: []\r\nname: "A: B"\r\n---\r\nbody: no\r\n');
  assert.deepEqual(f, { url: 'https://a.example/x?y=1', tags: ['one', 'two, three'], medium: ['voice', 'agentic, web'], empty: [], name: 'A: B' });
});

test('deadlines follow the zone through the clock change', () => {
  assert.equal(moment('2027-01-25 20:00 America/New_York').at.toISOString(), '2027-01-26T01:00:00.000Z');
  assert.equal(moment('2027-03-31 17:00 America/New_York').at.toISOString(), '2027-03-31T21:00:00.000Z');
  assert.equal(moment('2027-02-24 23:59 Asia/Kolkata').at.toISOString(), '2027-02-24T18:29:00.000Z');
  assert.equal(moment('2027-02-03').exact, false);
  for (const wrong of ['2027-03-14 02:30 America/New_York', '2027-01-25 20:00', '2027-01-25 20:00 Mars/Base', 'soon', undefined]) assert.equal(moment(wrong), null, String(wrong));
});

test('an hour that happens twice means the earlier one, a date that does not exist is refused', () => {
  assert.equal(moment('2027-10-31 02:30 Europe/Berlin').at.toISOString(), '2027-10-31T00:30:00.000Z');
  assert.equal(moment('2027-11-07 01:30 America/New_York').at.toISOString(), '2027-11-07T05:30:00.000Z');
  for (const wrong of ['2027-02-30', '2027-02-30 17:00 UTC', '2027-03-28 02:30 Europe/Berlin']) assert.equal(moment(wrong), null, wrong);
});

test('a date without an hour stays on the board that day, and does not open the window early', () => {
  const e = note(future.replace('opens: 2029-04-06 18:00 Europe/Berlin', 'opens: 2029-04-06'));
  const sameDay = new Date('2029-04-06T11:00:00Z'), dayAfter = new Date('2029-04-07T15:00:00Z'), later = new Date('2029-05-01T12:00:00Z');
  assert.match(board([e], sameDay), /today\s+Tidewater/);
  assert.match(plan(e, sameDay), /not started[\s\S]*product: only after the start/);
  assert.match(plan(e, dayAfter), /open now[\s\S]*product: yes, the window is open/);
  assert.match(plan(e, later), /closed/);
  assert.doesNotMatch(plan(e, later), /window is open/);
});

test('unknown is treated as not allowed, before the start and never after it', () => {
  assert.equal(allowed('unknown', false).generic, 'only after the start');
  assert.equal(allowed('something new', false).product, 'only after the start');
  assert.match(allowed('extend', false).product, /explain the change/);
  assert.match(allowed('none', true).product, /window is open/);
  assert.match(plan(note(future.replace('ai_tools: judged', 'ai_tools: unknown')), now), /Not confirmed, treat as not allowed\n  - ai_tools/);
});

test('ask turns open questions into a prompt, for live events only', () => {
  const open = note(future.replace('ai_tools: judged', 'ai_tools: unknown').replace('evidence: read', 'unverified: ["Is the robot shipped?"]\nevidence: read'));
  const text = ask([open, note(future), { ...open, event: 'Old Jam', status: 'done' }], now);
  assert.match(text, /## Tidewater Robotics Jam\n\nhttps:\/\/example.org\/rules\n\n1\. Are AI coding tools allowed[^\n]*\n2\. Is the robot shipped\?$/);
  assert.doesNotMatch(text, /Old Jam/);
  assert.equal(ask([open], new Date('2029-05-01')), 'No open questions.');
  // Same order as the board: what is due next is asked first, whatever the file is called.
  const order = ask([{ ...open, event: 'A Late Jam', opens: '2029-04-20', closes: '2029-04-25' }, { ...open, event: 'Z Soon Jam', opens: '2029-01-01', closes: '2029-03-01' }], new Date('2029-02-01T12:00:00Z'));
  assert.ok(order.indexOf('Z Soon Jam') < order.indexOf('A Late Jam'));
});

test('rules that were read and say nothing are a question for the organisers, not for the researcher', () => {
  const quiet = note(future.replace('ai_tools: judged', 'ai_tools: not-mentioned').replace('evidence: read', 'ask_organisers: ["When do applications close?"]\nevidence: read'));
  assert.deepEqual(check([quiet], [], now), []);
  assert.equal(ask([quiet], now), 'No open questions.');
  assert.match(organisers([quiet], now), /## Tidewater Robotics Jam\n\nhttps:\/\/example.org\/rules\n\n[^\n]+\n\n1\. Are AI coding tools allowed, and must their use be disclosed\?\n2\. When do applications close\?/);
  assert.match(plan(quiet, now), /AI tools\n  - not mentioned in the rules[^\n]*a person decides/);
  assert.match(plan(quiet, now), /The rules do not say[^\n]*\n  - Are AI coding tools allowed[^\n]*\n  - When do applications close\?/);
  assert.match(board([quiet], now), /not confirmed: 2/);
  assert.equal(organisers([note(future)], now), 'Nothing to ask the organisers.');
  assert.equal(allowed('not-mentioned', false).generic, 'only after the start');
});

test('check finds a bad field, a bad date, an old fact and a leaked event name', () => {
  const broken = note(future.replace('prior_work: generic', 'prior_work: mostly').replace('closes: 2029-04-08 12:00 Europe/Berlin', 'closes: 8 April').replace('team_max: 3', 'team_max:'));
  const bad = check([broken], [{ file: 'Core.md', text: 'We did this for the tidewater jam, the Tidewater Robotics Jam.' }], now).join('\n');
  for (const part of [/prior_work is "mostly"/, /closes "8 April" is not a date/, /team_max is empty/, /Core\.md: names the event "Tidewater Robotics Jam"/]) assert.match(bad, part);
  assert.match(check([note(future, { checked: '2029-01-01' })], [], now).join(), /94 days old/);
  assert.match(check([note(future, { checked: 'unknown', closes: 'unknown' })], [], now).join('\n'), /read the rules page again/);
  const shelf = { file: 'Shelf.md', text: '---\nchecked: 2028-12-01\n---\n' };
  assert.match(check([], [shelf], now).join(), /Shelf\.md: checked 125 days ago/);
  assert.deepEqual(check([], [shelf], now, { toolDays: 200 }), []);
});

test('check does not nag about an event that is still years away', () => {
  const at = (opens, checked) => check([note(future, { opens, closes: opens, checkpoints: [], checked })], [], now).join();
  assert.equal(at('2031-05-01', '2029-01-01'), '', '94 days old, 25 months to go');
  assert.match(at('2029-08-01', '2029-01-01'), /94 days old/, '94 days old, 4 months to go');
  assert.match(check([note(future, { opens: '2029-02-01', checked: '2029-01-01' })], [], now).join(), /94 days old/, 'already open');
  assert.match(at('unknown', '2029-01-01'), /94 days old/, 'nobody knows when it starts');
});

test('unlinked finds notes nobody can reach', () => {
  const files = [
    { file: 'Hackathons-Index.md', text: '| [[Wiki/Hackathons/Core\\|Core]] | [[Wiki/Hackathons/Events/Event-Moon-Jam|Moon]] | [[Event-Moon-Jam-2]] |' },
    { file: 'Core.md', text: '' }, { file: 'Lost.md', text: '' }, { file: 'Seasons/Season-2029.md', text: '[[Event-Moon-Jam-2]]' },
    { file: 'Events/Event-Template.md', text: '' }, { file: 'Events/Event-Moon-Jam.md', text: '' }, { file: 'Events\\Event-Moon-Jam-2.md', text: '' },
  ];
  assert.deepEqual(unlinked(files), ['Lost.md: not in Hackathons-Index.md', 'Seasons/Season-2029.md: not in Hackathons-Index.md', 'Events/Event-Template.md: not in Hackathons-Index.md', 'Events/Event-Moon-Jam.md: no season note links to it']);
  assert.deepEqual(unlinked(files.filter((f) => f.file === 'Core.md')), []);
});

test('command line: new makes a note once, board and check read it', () => {
  const vault = fs.mkdtempSync(path.join(os.tmpdir(), 'events-')), dir = path.join(vault, 'Wiki/Hackathons/Events');
  try {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'Event-Template.md'), future.replaceAll('Tidewater Robotics Jam', '<event name>').replace('checked: 2029-04-01', 'checked: <today>'));
    const run = (...args) => spawnSync(process.execPath, [path.join(import.meta.dirname, 'events.mjs'), ...args], { env: { ...process.env, KUNLE_VAULT: vault }, encoding: 'utf8' });
    assert.equal(run('new', 'Moon', 'Base:', 'Jam').status, 0);
    assert.deepEqual(load(dir).map((e) => [e.file, e.event]), [['Event-Moon-Base-Jam.md', 'Moon Base: Jam']]);
    assert.equal(run('new', 'Moon', 'Base:', 'Jam').status, 1);
    assert.match(run().stdout, /Moon Base: Jam/);
    assert.doesNotMatch(run().stdout, /Read first/);
    const head = '---\ntitle: A note\nread_when: always\nupdated: 2029-01-01\n---\n## Related\n';
    fs.writeFileSync(path.join(dir, '../Hackathon-START-HERE.md'), head);
    assert.match(run().stdout, /Read first: .*Hackathon-START-HERE\.md\n?$/);
    assert.match(run('plan', 'moon').stdout, /Hand in/);
    assert.match(run('ask').stdout, /No open questions/);
    assert.match(run('organisers').stdout, /Nothing to ask/);
    assert.equal(run('ask', 'nothing').status, 1);
    assert.equal(run('plan', 'nothing').status, 1);
    assert.equal(run('check').status, 0);
    // With an index and a season note there, the new event has to be linked from both. Naming it in the index is not a leak.
    fs.mkdirSync(path.join(dir, '../Seasons'));
    const index = path.join(dir, '../Hackathons-Index.md'), season = path.join(dir, '../Seasons/Season-1.md');
    fs.writeFileSync(index, `${head}[[Season-1]] [[Event-Template]] [[Hackathon-START-HERE]]`); fs.writeFileSync(season, head);
    assert.match(run('check').stderr, /Moon-Base-Jam\.md: not in Hackathons-Index\.md\n.*Moon-Base-Jam\.md: no season note/);
    fs.appendFileSync(index, ' [[Event-Moon-Base-Jam|Moon Base: Jam]]'); fs.appendFileSync(season, ' [[Event-Moon-Base-Jam]]');
    assert.equal(run('check').stderr, '');
    assert.doesNotMatch(run('plan', 'moon').stdout, /Season note/);
    fs.appendFileSync(season, '\n## Order\n- May 1: Moon Base: Jam\n');
    assert.match(run('plan', 'moon').stdout, /Season note, Order\n  - May 1: Moon Base: Jam/);
    fs.writeFileSync(path.join(dir, '../Seasons/Season-2.md'), '## Order\n- Moon Base: Jam is not linked here\n');
    assert.match(run('plan', 'moon').stdout, /May 1/);
    // A note that is gone leaves links behind, and those are reported.
    fs.appendFileSync(index, ' [[Season-2]]');
    fs.appendFileSync(path.join(dir, '../Seasons/Season-2.md'), head);
    fs.rmSync(path.join(dir, 'Event-Moon-Base-Jam.md'));
    assert.match(run('check').stderr, /Hackathons-Index\.md: link to Event-Moon-Base-Jam, which does not exist/);
  } finally { fs.rmSync(vault, { recursive: true, force: true }); }
});

test('a wrong test path is an error and never leads to the real vault', () => {
  const gone = path.join(os.tmpdir(), 'no-vault-here-', String(process.pid));
  for (const args of [[], ['new', 'Stray Jam'], ['check']]) {
    const r = spawnSync(process.execPath, [path.join(import.meta.dirname, 'events.mjs'), ...args], { env: { ...process.env, KUNLE_VAULT: gone }, encoding: 'utf8' });
    assert.equal(r.status, 1, args.join(' '));
    assert.match(r.stderr, /No vault with/);
    assert.equal(r.stdout, '');
  }
});

test('a fresh download shows invented events, and the settings of this computer win over them', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fresh-')), root = path.join(import.meta.dirname, '..'), core = path.join(tmp, 'core');
  const { KUNLE_VAULT, ...env } = process.env, run = (...args) => spawnSync(process.execPath, [path.join(core, 'events.mjs'), ...args], { env, encoding: 'utf8' });
  const mine = (text) => fs.writeFileSync(path.join(core, 'config.local.json'), text);
  try {
    fs.mkdirSync(core);
    for (const f of ['events.mjs', 'readmes.mjs', 'config.json']) fs.copyFileSync(path.join(root, 'core', f), path.join(core, f));
    fs.cpSync(path.join(root, 'example-vault'), path.join(tmp, 'example-vault'), { recursive: true });
    assert.match(run().stdout, /[234] days +Paper Lantern Jam \[entering\][\s\S]*Tin Robot Weekend[\s\S]*These events are invented/);
    assert.equal(run('check').stderr, '');
    assert.match(run('plan', 'lantern').stdout, /Season note, Order\n  - Days: \d{4}-\d\d-\d\d to \d{4}/);
    // The example notes hold no combos, so the plan offers the examples of the folder.
    fs.mkdirSync(path.join(tmp, 'projects'));
    fs.writeFileSync(path.join(tmp, 'projects/README.md'), '| # | Build | Medium | Tests |\n|---|---|---|---|\n| 04 | [Hero](04-hero) | web, voice | 6 |\n| 05 | [Tool](05-tool) | devtool | 4 |\n| 06 | [Deck](06-deck) | any | 5 |\n');
    assert.match(run('plan', 'lantern').stdout, /Combos made for web\n  - 04 Hero\n\n1 more combos fit any event/);
    mine('{ "vaults": ["C:\\Users\\you\\notes"] }');
    assert.match(run().stderr, /core\/config\.local\.json is not valid JSON, write paths with \/ and not with \\/);
    // A wrong path is an error. Showing the example instead would hide that the real notes are gone.
    mine('{ "vaults": ["nowhere"] }');
    assert.deepEqual([run().status, run().stdout], [1, '']);
    fs.mkdirSync(path.join(tmp, 'own/Wiki/Hackathons/Events'), { recursive: true });
    mine('{ "vaults": ["nowhere", "own"] }');
    assert.match(run().stdout, /^No live events/);
    assert.doesNotMatch(run().stdout, /invented/);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});

test('the example notes count days from today, so they never get old', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dated-')), day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString('sv-SE'); };
  try {
    fs.writeFileSync(path.join(dir, 'Event-A.md'), '---\nevent: A\nopens: <in 3 days> 18:00 America/New_York\ncloses: <in 1 day>\nchecked: <in 0 days>\n---\n');
    const [e] = load(dir);
    assert.deepEqual([e.opens, e.closes, e.checked], [`${day(3)} 18:00 America/New_York`, day(1), day(0)]);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('plan shows what the season note says about this event, and nothing about the others', () => {
  const text = [
    '# Season 2029', 'Tidewater Jam is in the intro.', '## What each event asks', '| Tidewater Jam | video |',
    '## Order (a proposal)', '', '| Days | Build | Only if |', '|---|---|---|', '| Apr 1 | **Moon Jam** | |', '| Apr 6 to 7 | **[[Events/Event-X\\|Tidewater Jam]]** | the robot came |', '| Apr 8 | rest | |', '| Apr 9 | the [[Events/Event-X\\|robots]] again | |', '',
    '- **Closest call:** the tidewater jam.', '- Something else.', '## Decisions to make', '1. **Tidewater Robotics Jam:** go or not?', '2. Moon Jam?', '## Lessons', 'Tidewater Jam was fun.',
  ].join('\r\n');
  const found = season(note(future), text);
  assert.deepEqual(found, [
    { title: 'Order (a proposal)', lines: ['Days: Apr 6 to 7; Build: Tidewater Jam; Only if: the robot came', 'Days: Apr 9; Build: the robots again', 'Closest call: the tidewater jam.'] },
    { title: 'Decisions to make', lines: ['Tidewater Robotics Jam: go or not?'] },
  ]);
  assert.match(plan(note(future), now, [], found), /Season note, Order \(a proposal\)\n  - Days: Apr 6 to 7[\s\S]*\n  - Closest call[\s\S]*Season note, Decisions to make\n  - Tidewater Robotics Jam: go or not\?/);
  assert.deepEqual(season(note(future), ''), []);
});

test('sign-up, place and a message to the organisers have a place of their own', () => {
  const e = (extra) => note(future, extra);
  assert.doesNotMatch(board([e()], now), /sign-up|asked/);
  assert.match(board([e({ signup: 'open' })], now), /not confirmed: 0\n +sign-up: not done yet$/);
  assert.match(plan(e({ signup: 'applied' }), now), /Still to do or to wait for\n  - sign-up: applied, waiting to hear/);
  assert.match(check([e({ signup: 'accepted' })], [], now).join(), /signup is "accepted", use one of open, applied, done/);
  // Only the person who enters knows whether the sign-up is done. A researcher can look up where it is.
  assert.equal(ask([e({ signup: 'unknown' })], now), 'No open questions.');
  assert.match(ask([e({ where: 'unknown' })], now), /1\. Is it online or in person\?/);
  const asked = e({ asked: '2029-04-01', ai_tools: 'not-mentioned' });
  assert.match(board([asked], now), /asked the organisers on 2029-04-01, 4 days ago/);
  assert.match(organisers([asked], now), /\(Sent to them on 2029-04-01, 4 days ago\. Send it again only if nobody answered\.\)/);
  assert.match(check([e({ asked: 'last week' })], [], now).join(), /asked "last week" is not a date/);
});

test('after the hand-in the board shows what is still owed, and nothing it does not need', () => {
  const after = new Date('2029-04-09T12:00:00Z'), e = note(future, { status: 'submitted', submit: ['site, up until 2029-05-20'] });
  assert.match(check([e], [], now).join(), /submit names 2029-05-20, add it to checkpoints/);
  const kept = { ...e, checkpoints: [...e.checkpoints, '2029-05-20 | the site has to stay up until this day'] };
  assert.deepEqual(check([kept], [], now), []);
  assert.match(board([kept], new Date('2029-05-01T12:00:00Z')), /19 days +Tidewater Robotics Jam \[submitted\]\n +the site has to stay up until this day: 2029-05-20 \(hour not confirmed\)$/);
  assert.match(board([kept], new Date('2029-06-01T12:00:00Z')), /no date ahead +Tidewater[^\n]*\n +handed in and nothing more is owed/);
  assert.match(board([note(future, { checkpoints: [] })], after), /set status to submitted, done or skipped/);
});

test('an event that is only announced waits for its rules page', () => {
  const e = note(future, { status: 'watching', rules: 'unknown', opens: 'unknown', closes: 'unknown', checkpoints: [], evidence: 'not-found' });
  assert.match(board([e], now), /^no date yet +Tidewater Robotics Jam \[watching\]\n +only announced so far, look for the rules page/);
  assert.match(plan(e, now), /nobody has read the rules yet/);
  assert.match(ask([e], now), /## Tidewater Robotics Jam\n\nNo rules page is known yet\. Find the official page first\.\n\n1\. What is the link to the full rules\?/);
});

test('check asks about a year that cannot be right', () => {
  assert.match(check([note(future, { closes: '2030-04-08 12:00 Europe/Berlin' })], [], now).join(), /closes 367 days after it opens, is the year right\?/);
  assert.match(check([note(future, { closes: '2028-04-08 12:00 Europe/Berlin' })], [], now).join(), /closes -363 days after it opens/);
});

test('an event with a short name does not make every word a leak', () => {
  const leak = (event, text) => check([note(future, { event, also_called: [] })], [{ file: 'Core.md', text }], now);
  assert.deepEqual(leak('Vision', 'A vision needs television and revisions.'), []);
  assert.match(leak('Vision', 'We built it for Vision, twice.').join(), /names the event "Vision"/);
  assert.match(leak('Moon Jam', 'the moon jam rules').join(), /names the event "Moon Jam"/);
});

test('untidy finds links to nowhere, broken tables, long dashes, thin headers and code that is gone', () => {
  const at = (text, code) => untidy([{ file: 'A.md', text: `---\ntitle: A\nread_when: now\nupdated: 2029-01-01\n---\n${text}\n## Related\n` }], (t) => t === 'Wiki/B', code);
  assert.deepEqual(at('[[Wiki/B|B]] [[Wiki/B#part|B]] [[#here]] `[[Wiki/Gone]]`\n| [[Wiki/B\\|B]] |\n```\n[[Wiki/Gone]]\n```\n'), []);
  assert.deepEqual(at('[[Wiki/Gone|B]]\n| [[Wiki/B|B]] |\na \u2014 b'), ['A.md: has a long dash', 'A.md: link to Wiki/Gone, which does not exist', 'A.md: write \\| in the link to Wiki/B, a plain | breaks the table']);
  assert.deepEqual(untidy([{ file: 'C.md', text: '---\ntitle: C\n---\nbare' }], () => true), ['C.md: no read_when in the header', 'C.md: no updated in the header', 'C.md: no part called Related at the end']);
  assert.deepEqual(at('Code: `x/projects/07-gate`, and projects/08-still-here/run.mjs', (f) => f === 'projects/08-still-here'), ['A.md: describes projects/07-gate, which is not in the code folder']);
});

test('blank keeps the file name plain', () => {
  assert.equal(blank('東京 ハッカソン 2030', '', '').file, 'Event-東京-ハッカソン-2030.md');
  assert.throws(() => blank('!!!', '', ''), /no letter or number/);
  const made = blank('Café & "Code" 2030!', 'event: "<event name>"\n<!-- guide -->\nhelp\n<!-- /guide -->\n\nmade <today>', '2030-01-02');
  assert.equal(made.file, 'Event-Cafe-Code-2030.md');
  assert.equal(made.text, 'event: "Café & \'Code\' 2030!"\nmade 2030-01-02');
});
