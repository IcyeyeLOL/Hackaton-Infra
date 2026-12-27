// Records one answer, cuts the network, and gets the same answer from the recording.
// Run: node projects/11-demo-tape/demo.mjs
import os from 'node:os';
import path from 'node:path';
import { createTape } from './tape.mjs';

console.error = console.log; // the tape's own messages go to stderr, one stream keeps the lines in order
let online = true;
globalThis.fetch = async () => { // stands in for a real weather service
  if (!online) throw new Error('no network');
  return new Response('sunny, 21 degrees');
};

const dir = path.join(os.tmpdir(), 'demo-tape'), url = 'https://weather.example/today';
const record = createTape({ mode: 'record', dir }), replay = createTape({ mode: 'replay', dir });
console.log('online: ', await (await record(url)).text());
online = false;
console.log('offline:', await (await replay(url)).text());
