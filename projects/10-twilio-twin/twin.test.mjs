import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createHandler, signatureFor } from './app.mjs';
import { createTwin, sign, observe } from './twin.mjs';

// One receipt scenario per end-to-end test.
const scenario = (id, fn) => test(id, async () => {
  let status = 'fail';
  try {
    await fn();
    status = 'pass';
  } finally {
    observe('scenarios', { type: 'scenario', id, status });
  }
});

const vectorUrl = 'https://mycompany.com/myapp.php?foo=1&bar=2';
const vector = (from) => ({
  CallSid: 'CA1234567890ABCDE', Caller: from, Digits: '1234', From: from, To: '+18005551212',
});

for (const [from, expected] of [
  ['+12349013030', '0/KCTR6DLpKmkAf8muzZqo1nDgQ='],
  ['+14158675309', 'RSOYDt4T1cUTdK1PDd93/VVr8B8='],
]) {
  test(`known vector ${from}`, () => {
    assert.equal(signatureFor('12345', vectorUrl, vector(from)), expected);
    assert.equal(sign('12345', vectorUrl, vector(from)), expected);
  });
}

const token = 'synthetic-test-token'; // secret-gate: allow fake token
const publicUrl = 'https://tunnel.example.test';
const params = { CallSid: 'CA-test', From: '+15555550100', To: '+15555550101', SpeechResult: 'book a slot' };
let server, call;

before(async () => {
  server = createServer(createHandler({ token, publicUrl }));
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  call = createTwin({ target: `http://127.0.0.1:${server.address().port}`, publicUrl, token });
});
after(() => {
  server.close();
  observe('scenarios', {
    type: 'run_meta', live_smoke: { source: 'none' },
    no_claim: 'No real Twilio: live TLS, tunnel URL rewriting, retries, speech recognition, TwiML schema and new webhook parameters are untested.',
  });
});

scenario('caller hears their words, then Twilio listens', async () => {
  const r = await call(params);
  assert.equal(r.status, 200);
  assert.equal(r.hears, 'You said: book a slot');
  assert.equal(r.then, 'Twilio listens for speech');
  assert.equal(r.story, 'the caller hears "You said: book a slot", then Twilio listens for speech');
  assert.match(r.xml, /<Gather input="speech"/);
});

scenario('tampered body is refused', async () => {
  const r = await call(params, { send: { ...params, SpeechResult: 'cancel everything' } });
  assert.equal(r.status, 403);
});

scenario('missing signature is refused', async () => {
  assert.equal((await call(params, { signature: null })).status, 403);
});

scenario('signature made for the local URL is refused', async () => {
  const local = sign(token, `http://127.0.0.1:${server.address().port}/voice`, params);
  assert.equal((await call(params, { signature: local })).status, 403);
});

scenario('speech is XML-escaped', async () => {
  const speech = '</Say><Hangup/> & "quotes" \'too\'';
  const r = await call({ ...params, SpeechResult: speech });
  assert.doesNotMatch(r.xml, /<Hangup/);
  assert.equal(r.hears, `You said: ${speech}`);
});

scenario('twin refuses a non-loopback or non-http target', async () => {
  for (const target of ['https://127.0.0.1:1', 'http://127.0.0.1.example.test', 'http://u:p@127.0.0.1:1']) { // secret-gate: allow fake address
    assert.throws(() => createTwin({ target, publicUrl, token }), /loopback/);
  }
});

scenario('twin refuses a webhook outside the contract', async () => {
  const { CallSid, ...missing } = params;
  const before = process.env.GSTACK_E2E_OBS_DIR;
  delete process.env.GSTACK_E2E_OBS_DIR; // deliberate violation, keep it out of the receipt
  try {
    await assert.rejects(call(missing), /contract violation at \/CallSid/);
  } finally {
    if (before) process.env.GSTACK_E2E_OBS_DIR = before;
  }
});
