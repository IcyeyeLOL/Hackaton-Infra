// Fake Twilio: signs a voice webhook, posts it to a loopback app, reads the TwiML back.
// Under gstack-e2e-receipt it also appends what it observed to $GSTACK_E2E_OBS_DIR.
import { createHmac } from 'node:crypto';
import { appendFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const CONTRACT = 'tests/contracts/twilio/voice-webhook.schema.json';
const schema = JSON.parse(readFileSync(join(import.meta.dirname, CONTRACT), 'utf8'));

export function observe(file, record) {
  const dir = process.env.GSTACK_E2E_OBS_DIR;
  if (dir) appendFileSync(join(dir, `${file}.ndjson`), JSON.stringify(record) + '\n');
}

export function sign(token, url, params) {
  const data = url + Object.keys(params).sort().map((k) => k + params[k]).join('');
  return createHmac('sha1', token).update(data).digest('base64');
}

const unescapeXml = (s) =>
  s.replace(/&(lt|gt|quot|apos|amp);/g, (_, e) => ({ lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' })[e]);

// Enforces only what the contract file uses: required, no extra names, string values.
function check(params) {
  const bad = schema.required.find((k) => !(k in params))
    ?? Object.keys(params).find((k) => !(k in schema.properties) || typeof params[k] !== 'string');
  if (bad === undefined) return;
  observe('twilio', { type: 'twin_violation', service: 'twilio', method: 'POST', route: '/voice', status: 422, pointer: `/${bad}`, detail: 'breaks the webhook contract' });
  throw new Error(`webhook contract violation at /${bad}`);
}

// target: where the app listens. publicUrl: what Twilio believes it is calling.
export function createTwin({ target, publicUrl, token }) {
  const { protocol, hostname, username, password, origin } = new URL(target);
  if (protocol !== 'http:' || !['127.0.0.1', 'localhost', '[::1]'].includes(hostname) || username || password) {
    throw new Error('twin only talks to plain http on loopback');
  }
  observe('twilio', {
    type: 'twin_meta', service: 'twilio', engine: 'custom-http', base_url: origin, expected_requests: '>=1',
    strict_contract_validation: true, contract_manifest: [{ kind: 'json-schema', path: CONTRACT, sha256: '' }],
    contract_parity: { status: 'local-only', operations_verified: [] },
  });
  return async function call(params, { signature, send = params } = {}) {
    check(send);
    const started = Date.now();
    const res = await fetch(origin + '/voice', {
      method: 'POST',
      redirect: 'error', // a redirect could leave loopback
      headers: signature === null ? {} : { 'X-Twilio-Signature': signature ?? sign(token, publicUrl + '/voice', params) },
      body: new URLSearchParams(send),
    });
    const xml = await res.text();
    observe('twilio', { type: 'twin_request', service: 'twilio', method: 'POST', route: '/voice', status: res.status, elapsed_ms: Date.now() - started });
    const hears = [...xml.matchAll(/<Say>([\s\S]*?)<\/Say>/g)].map((m) => unescapeXml(m[1])).join(' ');
    const then = res.status !== 200 ? 'the call fails' : xml.includes('<Gather ') ? 'Twilio listens for speech' : 'the call ends';
    return { status: res.status, xml, hears, then, story: `the caller hears "${hears}", then ${then}` };
  };
}
