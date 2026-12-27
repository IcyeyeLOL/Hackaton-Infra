import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { connect } from 'node:net';
import { join } from 'node:path';
import { createHandler, signatureFor } from './app.mjs';
import { sign } from './twin.mjs'; // independent signer, checked against the same vectors

const token = 'synthetic-test-token'; // secret-gate: allow fake token
const publicUrl = 'https://tunnel.example.test';
let server, base;

before(async () => {
  server = createServer(createHandler({ token, publicUrl }));
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

const post = (params, { path = '/voice', signature = sign(token, publicUrl + path, params), at = base } = {}) =>
  fetch(at + path, {
    method: 'POST',
    headers: signature === null ? {} : { 'X-Twilio-Signature': signature },
    body: new URLSearchParams(params),
  });

for (const [from, expected] of [
  ['+12349013030', '0/KCTR6DLpKmkAf8muzZqo1nDgQ='],
  ['+14158675309', 'RSOYDt4T1cUTdK1PDd93/VVr8B8='],
]) {
  test(`signature matches the known vector for ${from}`, () => {
    const params = { To: '+18005551212', From: from, Digits: '1234', Caller: from, CallSid: 'CA1234567890ABCDE' };
    assert.equal(signatureFor('12345', 'https://mycompany.com/myapp.php?foo=1&bar=2', params), expected);
  });
}

test('a signed call is asked how to help, inside a speech Gather', async () => {
  const res = await post({ CallSid: 'CA-test' });
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /^text\/xml/);
  assert.match(await res.text(), /<Response><Gather input="speech"><Say>How can I help\?<\/Say><\/Gather><\/Response>$/);
});

test('speech is repeated back XML-escaped', async () => {
  const res = await post({ SpeechResult: `</Say> & "a" 'b'` });
  assert.match(await res.text(), /<Say>You said: &lt;\/Say&gt; &amp; &quot;a&quot; &apos;b&apos;<\/Say>/);
});

test('control characters that XML forbids are dropped from speech', async () => {
  const res = await post({ SpeechResult: 'a\u0000b\u0008c' });
  assert.match(await res.text(), /<Say>You said: abc<\/Say>/);
});

test('the query string is part of the signed public URL', async () => {
  assert.equal((await post({ CallSid: 'CA-test' }, { path: '/voice?line=2' })).status, 200);
});

for (const [name, signature] of [['missing', null], ['short', 'abc'], ['wrong', `${'A'.repeat(27)}=`]]) {
  test(`a ${name} signature gets 403`, async () => {
    assert.equal((await post({ CallSid: 'CA-test' }, { signature })).status, 403);
  });
}

test('another route gets 404', async () => {
  assert.equal((await post({}, { path: '/other' })).status, 404);
});

test('an oversized body gets 413', async () => {
  assert.equal((await post({ SpeechResult: 'x'.repeat(30_000) })).status, 413);
});

test('a handler without token or public URL is refused', () => {
  assert.throws(() => createHandler({ publicUrl }), /required/);
  assert.throws(() => createHandler({ token }), /required/);
});

test('an upload cut off halfway does not crash the handler', async () => {
  const handler = createHandler({ token, publicUrl });
  let socket, started;
  const handled = new Promise((resolve) => { started = resolve; });
  const cut = createServer((req, res) => {
    started({ done: handler(req, res) });
    setImmediate(() => socket.destroy());
  });
  await new Promise((r) => cut.listen(0, '127.0.0.1', r));
  socket = connect(cut.address().port, '127.0.0.1');
  socket.write('POST /voice HTTP/1.1\r\nHost: x\r\nContent-Length: 100\r\n\r\nFrom=');
  try {
    await assert.doesNotReject((await handled).done);
  } finally {
    cut.close();
  }
});

test('a trailing slash on the public URL still matches what Twilio signed', async () => {
  const slashed = createServer(createHandler({ token, publicUrl: `${publicUrl}/` }));
  await new Promise((r) => slashed.listen(0, '127.0.0.1', r));
  try {
    assert.equal((await post({ CallSid: 'CA-test' }, { at: `http://127.0.0.1:${slashed.address().port}` })).status, 200);
  } finally {
    slashed.close();
  }
});

test('a public URL without https is refused', () => {
  assert.throws(() => createHandler({ token, publicUrl: 'http://tunnel.example.test' }), /https/);
});

test('noncharacters that XML forbids are dropped from speech', async () => {
  const res = await post({ SpeechResult: 'a\uFFFEb\uFFFFc' });
  assert.match(await res.text(), /<Say>You said: abc<\/Say>/);
});

test('node app.mjs serves on loopback and prints its address', async () => {
  const child = spawn(process.execPath, [join(import.meta.dirname, 'app.mjs')], {
    env: { ...process.env, TWILIO_AUTH_TOKEN: token, PUBLIC_URL: publicUrl, PORT: '0' },
  });
  try {
    const line = await new Promise((resolve, reject) => {
      child.stdout.once('data', (d) => resolve(String(d)));
      child.once('exit', () => reject(new Error('app exited without printing an address')));
    });
    const at = line.match(/http:\/\/127\.0\.0\.1:\d+/)[0];
    assert.equal((await post({ CallSid: 'CA-test' }, { at })).status, 200);
  } finally {
    child.kill();
  }
});
