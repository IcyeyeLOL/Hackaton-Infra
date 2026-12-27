// POST /voice for Twilio: checks X-Twilio-Signature, answers TwiML that gathers speech.
// Run: TWILIO_AUTH_TOKEN=... PUBLIC_URL=https://your-tunnel node app.mjs  (PORT defaults to 3000)
// Guide: README.md in this folder
import { createServer } from 'node:http';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { pathToFileURL } from 'node:url';

export function signatureFor(token, url, params) {
  const data = Object.keys(params).sort().reduce((text, name) => text + name + params[name], url);
  return createHmac('sha1', token).update(data).digest('base64');
}

const entities = { '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' };
const xmlText = (s) => s.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFE\uFFFF]/g, '').replace(/[<>&"']/g, (c) => entities[c]);

// publicUrl is the address Twilio called (tunnel or proxy), never the local one.
export function createHandler({ token, publicUrl }) {
  if (!token || !publicUrl) throw new Error('token and publicUrl are required');
  if (!publicUrl.startsWith('https://')) throw new Error('publicUrl must be https');
  const base = publicUrl.replace(/\/+$/, '');
  return async (req, res) => {
    const reply = (status, body) => res.writeHead(status, body && { 'Content-Type': 'text/xml' }).end(body);
    if (req.method !== 'POST' || req.url.split('?')[0] !== '/voice') return reply(404);
    let body = '';
    req.setEncoding('utf8');
    try {
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 20_000) return reply(413);
      }
    } catch {
      return; // caller hung up mid-upload; an unhandled rejection would end the process
    }
    const params = Object.fromEntries(new URLSearchParams(body));
    const expected = Buffer.from(signatureFor(token, base + req.url, params));
    const got = Buffer.from(req.headers['x-twilio-signature'] ?? '');
    if (got.length !== expected.length || !timingSafeEqual(got, expected)) return reply(403);
    const line = params.SpeechResult ? `You said: ${params.SpeechResult}` : 'How can I help?';
    reply(200, `<?xml version="1.0" encoding="UTF-8"?><Response><Gather input="speech"><Say>${xmlText(line)}</Say></Gather></Response>`);
  };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const { TWILIO_AUTH_TOKEN: token, PUBLIC_URL: publicUrl, PORT = 3000 } = process.env;
  const server = createServer(createHandler({ token, publicUrl }));
  server.listen(PORT, '127.0.0.1', () => console.log(`listening on http://127.0.0.1:${server.address().port}`));
}
