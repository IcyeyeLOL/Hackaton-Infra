// Four things a caller might say, with rules only and no model.
// Run: node projects/23-voice-intent/demo.mjs
import { parse } from './intent.mjs';

for (const said of ['Um, can I book Tuesday at 3?', 'Move me from Monday to Friday at 10', "I don't want to cancel", 'Can I talk to a person?']) {
  const { reason, intent, day, time } = await parse(said);
  console.log(`${said}\n  ${reason ? `hand over: ${reason}` : `${intent}, ${day}, ${time}`}`);
}
