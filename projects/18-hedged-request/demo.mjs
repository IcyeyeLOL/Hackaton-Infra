// The first source hangs. After 100 ms the second one is asked too, and its answer wins.
// Run: node projects/18-hedged-request/demo.mjs
import { hedge } from './hedge.mjs';

const source = (name, ms) => (signal) => new Promise((resolve, reject) => {
  console.log(`${name} is asked`);
  const timer = setTimeout(resolve, ms, `the answer of ${name}`);
  signal.addEventListener('abort', () => { clearTimeout(timer); console.log(`${name} is stopped`); reject(signal.reason); });
});
console.log(`you get ${await hedge([source('source 1', 5000), source('source 2', 50)], { delayMs: 100 })}`);
