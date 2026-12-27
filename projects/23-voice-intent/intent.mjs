// Caller speech to one intent: rules first, a model only when the rules are unsure.
// Use: await parse(transcript, { askModel }). Words are defined in GLOSSARY.md.
// Test: node --test "projects/23-voice-intent/*.test.mjs"
// Guide: README.md in this folder

const DAYS = ['today', 'tomorrow', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const NEEDS = { book: ['day', 'time'], move: ['day', 'time'], cancel: ['day'], hours: [] };
const RULES = {
  book: /\b(book|schedule|set up|make an appointment)\b/,
  move: /\b(move|reschedule|change|push back|switch)\b/,
  cancel: /\bcancel\b/,
  hours: /\bhours\b|\b(are|do) you (open|close)\b/,
  person: /\b(real person|human|representative|operator|(talk|speak) (to|with) (a |the )?(person|someone|receptionist))\b/,
};
const TIME = /\b(?:(at|to|around)\s+)?(\d{1,2})(?:[:.](\d{2}))?\s*(a\.?m\.?|p\.?m\.?|o'clock)?(?![\w:])/g;
const escalate = (reason) => ({ kind: 'escalate', reason });

function toTime([, lead, h, min = '00', suffix = '']) {
  let clock = Number(h);
  if (!lead && !suffix && min === '00') return null; // a lone number, such as "2 kids"
  if (/^[ap]/.test(suffix)) clock = (clock % 12) + (suffix[0] === 'p' ? 12 : 0);
  else if (clock >= 1 && clock <= 5) clock += 12;
  else if (clock >= 6 && clock <= 8) return null;
  return `${String(clock).padStart(2, '0')}:${min}`;
}

export function readRules(transcript) {
  const text = transcript.toLowerCase().replaceAll('\u2019', "'").replace(/\b(um+|uh+|er+|hmm+|you know)\b,?/g, ' ').replace(/\s+/g, ' ');
  const intents = Object.keys(RULES).filter((name) => RULES[name].test(text));
  let days = [...text.matchAll(new RegExp(`\\b(${DAYS.join('|')})\\b`, 'g'))].map((m) => m[1]);
  let times = [...text.matchAll(TIME)].map(toTime).filter(Boolean);
  if (intents[0] === 'move') [days, times] = [days.slice(-1), times.slice(-1)]; // "from X to Y": Y wins
  const newDay = new RegExp(`\\b(to|for|until) (next |this )?(${DAYS.join('|')})\\b`);
  const doubts = Object.entries({
    'old or new day': intents[0] === 'move' && days.length > 0 && !newDay.test(text),
    'no single intent': intents.length !== 1,
    'several days': new Set(days).size > 1,
    'several times': new Set(times).size > 1,
    negation: /\b(not|never)\b|n't\b/.test(text),
    'second thought': /\b(or|no wait|actually|instead)\b/.test(text),
  }).filter(([, present]) => present).map(([doubt]) => doubt);
  const confidence = Math.max(0, 1 - 0.3 * doubts.length);
  return { intents, intent: intents[0], day: days[0] ?? null, time: times[0] ?? null, confidence, doubts };
}

// The boundary: both outside inputs, transcript and model answer, are checked here.
const isHeard = (transcript) => typeof transcript === 'string' && transcript.trim() !== '';

// The one gate for anything that claims to be a result, from the rules or from a model.
function accept(answer, confidence) {
  const { intent, day = null, time = null } = answer ?? {};
  if (intent === 'person') return escalate('caller asked for a person');
  if (typeof intent !== 'string' || !Object.hasOwn(NEEDS, intent)) return escalate(`unknown intent: ${intent}`);
  if (day !== null && !DAYS.includes(day)) return escalate(`unknown day: ${day}`);
  if (time !== null && (typeof time !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time))) return escalate(`bad time: ${time}`);
  const given = { day, time };
  return { intent, day, time, confidence, missing: NEEDS[intent].filter((k) => given[k] === null) };
}

export async function parse(transcript, { askModel, threshold = 0.95 } = {}) {
  if (!isHeard(transcript)) return escalate('nothing heard');
  const found = readRules(transcript);
  if (found.intents.length > 1) return escalate(`more than one intent:${found.intents.join(', ')}`);
  if (found.confidence >= threshold) return accept(found, found.confidence);
  if (!askModel) return escalate('rules unsure and no model');
  try {
    // The model returns an object, its confidence is not taken from it.
    return accept(await askModel(transcript), 0.6);
  } catch {
    return escalate('model call failed');
  }
}
