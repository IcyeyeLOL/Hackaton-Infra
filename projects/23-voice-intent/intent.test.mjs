import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse } from './intent.mjs';

const ok = (intent, day, time, missing = []) => ({ intent, day, time, missing });
const esc = { kind: 'escalate' };

// [transcript, expected, what the stub model would say if asked]
const calls = [
  ['Um, I want to book for Tuesday at 3', ok('book', 'tuesday', '15:00')],
  ['uh can you schedule me tomorrow at, hmm, 3:30 pm please', ok('book', 'tomorrow', '15:30')],
  ['Book me Friday at 10 a.m.', ok('book', 'friday', '10:00')],
  ['I need to reschedule from Monday at 2 to Thursday at 4', ok('move', 'thursday', '16:00')],
  ['Please cancel my appointment on Wednesday', ok('cancel', 'wednesday', null)],
  ['cancel it', ok('cancel', null, null, ['day'])],
  ['What are your hours?', ok('hours', null, null)],
  ['Can I talk to a person please', esc],
  ['I want to cancel Tuesday and what are your hours', esc],
  ['Book something Friday at 7', ok('book', 'friday', null, ['time'])],
  ["I can't make it on Tuesday", ok('cancel', 'tuesday', null), { intent: 'cancel', day: 'tuesday' }],
  ["Don't cancel my Friday one", esc, { intent: 'keep', day: 'friday' }],
  ['Book Monday or Tuesday at 9', ok('book', 'monday', '09:00'), { intent: 'book', day: 'monday', time: '09:00' }],
];

test('transcripts: rules first, model only for the unsure ones', async () => {
  const asked = [];
  for (const [said, expected, model] of calls) {
    const result = await parse(said, { askModel: async (t) => (asked.push(t), model) });
    if (expected === esc) assert.equal(result.kind, 'escalate', said);
    else {
      const { confidence, ...rest } = result;
      assert.deepEqual(rest, expected, said);
    }
  }
  assert.deepEqual(asked, calls.filter((c) => c[2]).map((c) => c[0]));
});

// Ten messy sentences. A third entry means the rules were unsure and the stub model answered.
const messy = [
  ["Uh, so, I'd like to book, um, Thursday at 11", ok('book', 'thursday', '11:00')],
  ["Yeah hi, can we push back my thing to Monday at, er, 4 o'clock", ok('move', 'monday', '16:00')],
  ['um cancel Friday, please', ok('cancel', 'friday', null)],
  ['you know, what time do you close?', ok('hours', null, null)],
  ['Um, cancel Tuesday and, uh, book me Thursday at 3', esc],
  ['I don\u2019t want to cancel, hmm, Friday', esc, { intent: 'keep' }],
  ['Schedule me... Tuesday, no wait, Wednesday at 2', ok('book', 'wednesday', '14:00'), { intent: 'book', day: 'wednesday', time: '14:00' }],
  ['Hmm I need to come in sometime next week', ok('book', null, null, ['day', 'time']), { intent: 'book' }],
  ["I won't make it tomorrow", ok('cancel', 'tomorrow', null), { intent: 'cancel', day: 'tomorrow' }],
  ['can you book me Monday at 9 or maybe 10', ok('book', 'monday', null, ['time']), { intent: 'book', day: 'monday' }],
];

test('ten messy sentences: five need the model', async () => {
  const asked = [];
  for (const [said, expected, model] of messy) {
    const { confidence, reason, ...result } = await parse(said, { askModel: async (t) => (asked.push(t), model) });
    assert.deepEqual(result, expected, said);
  }
  assert.deepEqual(asked, messy.filter((c) => c[2]).map((c) => c[0]));
  assert.equal(asked.length, 5);
});

test("a move that names only the old day is not taken as the new day", async () => {
  const askModel = async () => ({ intent: 'move' });
  const { day, missing } = await parse('I need to move my Monday appointment', { askModel });
  assert.deepEqual({ day, missing }, { day: null, missing: ['day', 'time'] });
});

test('a model answer with an unknown intent or a bad value is rejected',async () => {
  for (const answer of [{ intent: 'refund' }, { intent: 'toString' }, { intent: 'book', time: '3pm' }, undefined]) {
    const r = await parse('something odd', { askModel: async () => answer });
    assert.equal(r.kind, 'escalate', JSON.stringify(answer));
  }
});

test('outside input of the wrong shape is rejected, not coerced', async () => {
  const wrong = [null, 'book', { intent: ['book'] }, { intent: ['person'] }, { intent: 'book', time: ['15:00'] }];
  for (const answer of wrong) {
    const r = await parse('something odd', { askModel: async () => answer });
    assert.match(r.reason ?? '', /^(unknown intent|bad time)/, JSON.stringify(answer));
  }
  for (const said of [undefined, null, 42, ['book Friday']]) assert.equal((await parse(said)).reason, 'nothing heard');
});

test('silence, no model and a failing model all escalate',async () => {
  assert.equal((await parse('  ')).reason, 'nothing heard');
  assert.equal((await parse('hello there')).kind, 'escalate');
  const down = async () => { throw new Error('offline'); };
  assert.equal((await parse('hello there', { askModel: down })).reason, 'model call failed');
});

// Both were wrong until probed: a head count read as a time, and "3.30" cut to 3:00.
test('a head count is not a time, and 3.30 keeps its minutes', async () => {
  assert.equal((await parse('book a table for 2 on Friday')).time, null);
  assert.equal((await parse('book Friday at 3.30')).time, '15:30');
});
