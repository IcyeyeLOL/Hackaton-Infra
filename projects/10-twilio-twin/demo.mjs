// The fake Twilio calls the app three times, all on this computer.
// Run: node projects/10-twilio-twin/demo.mjs
import { createServer } from 'node:http';
import { createHandler } from './app.mjs';
import { createTwin } from './twin.mjs';

const token = 'synthetic-demo-token'; // secret-gate: allow fake token
const publicUrl = 'https://tunnel.example.test';
const server = createServer(createHandler({ token, publicUrl }));
await new Promise((ready) => server.listen(0, '127.0.0.1', ready));
const call = createTwin({ target: `http://127.0.0.1:${server.address().port}`, publicUrl, token });

const caller = { CallSid: 'CA-demo', From: '+15555550100', To: '+15555550101' };
console.log(`1. ${(await call(caller)).story}`);
console.log(`2. ${(await call({ ...caller, SpeechResult: 'Tuesday at three' })).story}`);
console.log(`3. a forged signature gets status ${(await call(caller, { signature: 'forged' })).status}`);
server.close();
