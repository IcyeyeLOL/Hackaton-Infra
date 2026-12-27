import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { appendFileSync } from 'node:fs';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createTape, tapeName } from './tape.mjs';

const dir = await mkdtemp(path.join(os.tmpdir(), 'tape-'));
after(() => rm(dir, { recursive: true, force: true }));

// Receipt observations: written only when an e2e receipt runner provides the folder.
const SERVICE = 'ask-api';
function observe(record) {
  const obs = process.env.GSTACK_E2E_OBS_DIR;
  if (!obs) return;
  const file = record.type === 'scenario' ? 'scenarios' : SERVICE;
  appendFileSync(path.join(obs, `${file}.ndjson`), JSON.stringify(record) + '\n');
}
observe({ type: 'run_meta', no_claim: 'Local twin only: no real API, TLS, quotas or schema drift.', live_smoke: { source: 'none' } });

const scenario = (id, run) => test(id, async () => {
  let status = 'fail';
  try {
    await run();
    status = 'pass';
  } finally {
    observe({ type: 'scenario', id, status });
  }
});

// The twin's contract: POST /ask, a synthetic sk_test_ bearer key, JSON { q: non-empty string }.
function violation(req, text) {
  if (!/^Bearer sk_test_/.test(req.headers.authorization ?? '')) return ['/authorization', 'send a synthetic Bearer sk_test_ key'];
  if (req.headers['content-type'] !== 'application/json') return ['/content-type', 'send application/json'];
  let q;
  try { q = JSON.parse(text)?.q; } catch { return ['', 'send a JSON body']; }
  if (typeof q !== 'string' || !q) return ['/q', 'send q as a non-empty string'];
}

async function withTwin(run) {
  let hits = 0;
  const server = createServer(async (req, res) => {
    hits += 1;
    idle.refresh();
    let text = '';
    for await (const chunk of req) text += chunk;
    const seen = { service: SERVICE, method: req.method, route: req.url };
    const reply = (status, type, body) => {
      res.writeHead(status, { 'content-type': type, 'set-cookie': 'sid=server-secret' });
      res.end(JSON.stringify(body));
    };
    const problem = (status, title, pointer, fix) =>
      reply(status, 'application/problem+json', { type: 'about:blank', title, status, detail: fix, pointer, fix });
    if (req.method !== 'POST' || req.url !== '/ask') {
      observe({ type: 'twin_unmatched', ...seen, status: 501 });
      return problem(501, 'Unknown Route', '', 'use POST /ask');
    }
    const bad = violation(req, text);
    if (bad) {
      observe({ type: 'twin_violation', ...seen, status: 422, pointer: bad[0], detail: bad[1] });
      return problem(422, 'Contract Violation', ...bad);
    }
    observe({ type: 'twin_request', ...seen, status: 201 });
    reply(201, 'application/json', { answer: 42 });
  });
  const idle = setTimeout(() => { server.closeAllConnections(); server.close(); }, 30_000).unref();
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  console.log(`TWIN_READY service=${SERVICE} url=${base}`);
  observe({ type: 'twin_meta', service: SERVICE, engine: 'custom-http', base_url: base, expected_requests: '>=1', strict_contract_validation: true, contract_manifest: [] });
  try {
    await run(`${base}/ask`, () => hits);
  } finally {
    clearTimeout(idle);
    server.closeAllConnections();
    await new Promise((r) => server.close(r));
  }
  return `${base}/ask`;
}

const init = {
  method: 'POST',
  body: '{"q":"hours"}',
  headers: { 'content-type': 'application/json', authorization: 'Bearer sk_test_top-secret', cookie: 'c=top-cookie', 'x-api-key': 'top-key' },
};

scenario('record, close the server, replay still works', async () => {
  const url = await withTwin(async (u, hits) => {
    const record = createTape({ mode: 'record', dir });
    assert.deepEqual(await (await record(u, init)).json(), { answer: 42 });
    await record(u, init);
    assert.equal(hits(), 2);
  });
  const res = await createTape({ mode: 'replay', dir })(url, init);
  assert.equal(res.status, 201);
  assert.equal(res.headers.get('x-tape'), 'replayed');
  assert.deepEqual(await res.json(), { answer: 42 });
});

scenario('recording twice leaves one file with no secrets', async () => {
  const files = await readdir(dir);
  assert.equal(files.length, 1);
  const text = await readFile(path.join(dir, files[0]), 'utf8');
  assert.doesNotMatch(text, /secret|top-|authorization|cookie|api-key/i);
});

scenario('a missing tape says how to record and never touches the network', async () => {
  await withTwin(async (url, hits) => {
    await assert.rejects(createTape({ mode: 'replay', dir })(url, { method: 'POST', body: 'other' }), /mode 'record'/);
    assert.equal(hits(), 0);
  });
});

scenario('live mode calls through and a binary body is refused', async () => {
  await withTwin(async (url, hits) => {
    assert.equal((await createTape({ mode: 'live', dir })(url, init)).status, 201);
    assert.equal(hits(), 1);
    await assert.rejects(createTape({ mode: 'record', dir })(url, { method: 'POST', body: new Uint8Array([1]) }), /string/);
    assert.equal(hits(), 1);
  });
});

scenario('eight recordings of one request at once all succeed', async () => {
  const fresh = path.join(dir, 'parallel');
  await withTwin(async (url) => {
    const record = createTape({ mode: 'record', dir: fresh });
    await Promise.all(Array.from({ length: 8 }, () => record(url, init)));
  });
  assert.equal((await readdir(fresh)).length, 1);
});

scenario('a damaged tape asks for a new recording, an empty 204 replays', async () => {
  const url = 'http://127.0.0.1:1/x';
  const file = path.join(dir, tapeName('GET', url));
  const replay = createTape({ mode: 'replay', dir });
  for (const text of ['{"status":2', '{}', 'null']) {
    await writeFile(file, text);
    await assert.rejects(replay(url), /damaged tape.*mode 'record'/);
  }
  await writeFile(file, '{"status":204,"contentType":"","body":""}');
  assert.equal((await replay(url)).status, 204);
});

scenario('after a crash at any point of a write, recording again leaves one good file', async () => {
  const crashed = path.join(dir, 'crash');
  await withTwin(async (url) => {
    const record = createTape({ mode: 'record', dir: crashed });
    const replay = createTape({ mode: 'replay', dir: crashed });
    const name = tapeName(init.method, url, init.body);
    const file = path.join(crashed, name);
    await record(url, init);
    const good = await readFile(file, 'utf8');
    // What a killed process can leave: a .tmp cut anywhere, with or without an older tape.
    for (const older of [true, false]) {
      for (const cut of [0, 1, good.length >> 1, good.length]) {
        if (!older) await rm(file, { force: true });
        await writeFile(`${file}.tmp`, good.slice(0, cut));
        if (older) assert.equal((await replay(url, init)).status, 201);
        else await assert.rejects(replay(url, init), /no tape/);
        await record(url, init);
        assert.deepEqual(await readdir(crashed), [name]);
        assert.equal(await readFile(file, 'utf8'), good);
      }
    }
  });
});

scenario('the twin rejects what its contract does not allow',async () => {
  await withTwin(async (url) => {
    const live = createTape({ mode: 'live', dir });
    const bad = await live(url, { ...init, body: '{"q":7}' });
    assert.equal(bad.status, 422);
    assert.equal(bad.headers.get('content-type'), 'application/problem+json');
    assert.equal((await bad.json()).pointer, '/q');
    const liveKey = { ...init.headers, authorization: 'Bearer sk_live_x' };
    assert.equal((await live(url, { ...init, headers: liveKey })).status, 422);
    assert.equal((await live(url)).status, 501);
  });
});
