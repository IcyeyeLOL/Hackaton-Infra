// Record API answers once, replay them when the venue wifi dies.
// Use: const f = createTape({ mode: 'record' | 'replay' | 'live', dir }); await f(url, { method, body })
// Guide: README.md in this folder
import { createHash } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';

// The key is the request, not the answer: a tape never goes stale on its own, so record again to refresh it.
// shortcut: headers are not in the key (keys and cookies rotate), add one here if it ever changes the answer.
export function tapeName(method, url, body = '') {
  return createHash('sha256').update(JSON.stringify([method.toUpperCase(), url, body])).digest('hex') + '.json';
}

// One write per tape at a time (Windows refuses overlapping renames). The fixed .tmp
// name means a leftover from a crash is simply overwritten by the next recording.
const writes = new Map();
function save(file, text) {
  const next = (writes.get(file) ?? Promise.resolve()).catch(() => {}).then(async () => {
    await writeFile(`${file}.tmp`, text);
    await rename(`${file}.tmp`, file);
  });
  writes.set(file, next);
  return next;
}

// A missing or damaged tape is a miss. Replay cannot refetch, so it says how to record.
async function load(file, request) {
  try {
    const tape = JSON.parse(await readFile(file, 'utf8'));
    if (typeof tape.body !== 'string' || typeof tape.contentType !== 'string') throw new Error('tape fields missing');
    const bytes = Buffer.from(tape.body, 'base64');
    // A 204 or 304 answer may not carry even an empty body.
    return new Response(bytes.length ? bytes : null, {
      status: tape.status,
      headers: { 'content-type': tape.contentType, 'x-tape': 'replayed' },
    });
  } catch (cause) {
    if (cause.code && cause.code !== 'ENOENT') throw cause;
    const problem = cause.code ? 'no' : 'damaged';
    throw new Error(`${problem} tape for ${request}. Run this request once with mode 'record' while online.`, { cause });
  }
}

export function createTape({ mode, dir }) {
  if (!['record', 'replay', 'live'].includes(mode)) throw new Error(`unknown tape mode: ${mode}`);
  return async (url, init = {}) => {
    if (mode === 'live') return fetch(url, init);
    const { method = 'GET', body } = init;
    // Only text bodies: a FormData or stream would hash to the same key for different content.
    if (body != null && typeof body !== 'string' && !(body instanceof URLSearchParams)) {
      throw new Error('tape needs a string or URLSearchParams body');
    }
    const name = tapeName(method, String(url), body == null ? '' : String(body));
    const file = path.join(dir, name);
    if (mode === 'replay') {
      const replayed = await load(file, `${method} ${String(url).split('?')[0]}`);
      // Says on screen that the demo is running from a recording.
      console.error(`tape: replayed a RECORDED answer ${name.slice(0, 12)}`);
      return replayed;
    }
    const res = await fetch(url, init);
    const bytes = Buffer.from(await res.clone().arrayBuffer());
    // An allowlist: request headers are never written, so no key or cookie can leak from them.
    const tape = { status: res.status, contentType: res.headers.get('content-type') ?? '', body: bytes.toString('base64') };
    await mkdir(dir, { recursive: true });
    await save(file, JSON.stringify(tape));
    console.error(`tape: recorded ${name.slice(0, 12)}`);
    return res;
  };
}
