// Run: node --test "projects/18-hedged-request/*.test.mjs"
import test from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';
import { hedge } from './hedge.mjs';

// A real timed call. It keeps the signal it was given, so a test can see if it started and was aborted.
function source(ms, answer, { fails = false } = {}) {
  const call = async signal => {
    call.signal = signal;
    await sleep(ms, undefined, { signal });
    if (fails) throw new Error(answer);
    return answer;
  };
  return call;
}

test('a quick first call wins and the next never starts', async () => {
  const [a, b] = [source(5, 'a'), source(5, 'b')];
  assert.equal(await hedge([a, b], { delayMs: 50 }), 'a');
  await sleep(70);
  assert.equal(b.signal, undefined);
});

test('a slow call is hedged; the loser is aborted and the winner is not', async () => {
  const [a, b] = [source(500, 'a'), source(5, 'b')];
  assert.equal(await hedge([a, b], { delayMs: 20 }), 'b');
  assert.equal(a.signal.aborted, true);
  assert.equal(b.signal.aborted, false);
});

test('the first call can still win after the hedge started', async () => {
  const [a, b] = [source(40, 'a'), source(500, 'b')];
  assert.equal(await hedge([a, b], { delayMs: 10 }), 'a');
  assert.equal(b.signal.aborted, true);
});

test('a failure starts the next call at once', async () => {
  const calls = [source(5, 'down', { fails: true }), source(5, 'b')];
  assert.equal(await hedge(calls, { delayMs: 1000, timeoutMs: 300 }), 'b');
});

test('a synchronous throw is a failure, and a falsy answer is a success', async () => {
  const broken = () => { throw new Error('sync'); };
  assert.equal(await hedge([broken, () => 0]), 0);
});

test('all failed: AggregateError with the errors in call order', async () => {
  const calls = [source(30, 'first', { fails: true }), source(1, 'second', { fails: true })];
  await assert.rejects(hedge(calls, { delayMs: 5 }), error => {
    assert.ok(error instanceof AggregateError);
    assert.deepEqual(error.errors.map(e => e.message), ['first', 'second']);
    return true;
  });
});

test('timeout: TimeoutError, every started call gets it, nothing new starts', async () => {
  const [a, b, c] = [source(500, 'a'), source(500, 'b'), source(1, 'c')];
  await assert.rejects(hedge([a, b, c], { delayMs: 30, timeoutMs: 45 }), { name: 'TimeoutError' });
  assert.equal(a.signal.reason.name, 'TimeoutError');
  assert.equal(b.signal.reason.name, 'TimeoutError');
  await sleep(40);
  assert.equal(c.signal, undefined);
});

test('caller abort during the race: rejects with the reason and passes it on', async () => {
  const [a, b] = [source(500, 'a'), source(500, 'b')];
  const controller = new AbortController();
  const reason = new Error('user left');
  setTimeout(() => controller.abort(reason), 10);
  await assert.rejects(hedge([a, b], { delayMs: 200, signal: controller.signal }), e => e === reason);
  assert.equal(a.signal.reason, reason);
  assert.equal(b.signal, undefined);
});

test('a signal that is already aborted starts nothing', async () => {
  const a = source(1, 'a');
  await assert.rejects(hedge([a], { signal: AbortSignal.abort() }), { name: 'AbortError' });
  assert.equal(a.signal, undefined);
});

test('a later caller abort does not touch the winner', async () => {
  const a = source(1, 'a');
  const controller = new AbortController();
  await hedge([a], { signal: controller.signal });
  controller.abort();
  assert.equal(a.signal.aborted, false);
});

test('an aborted loser does not start the next call', async () => {
  const [a, b, c] = [source(30, 'a'), source(500, 'b'), source(1, 'c')];
  assert.equal(await hedge([a, b, c], { delayMs: 20 }), 'a');
  await sleep(30);
  assert.equal(c.signal, undefined);
});

// 100 requests at once. Returns the sorted latencies and how many backup calls were made.
async function load(slowEvery, options) {
  let backups = 0;
  const times = await Promise.all(Array.from({ length: 100 }, async (_, i) => {
    const before = performance.now();
    const backup = source(5, 'b');
    await hedge([source(i % slowEvery === 0 ? 200 : 5, 'a'), signal => (backups++, backup(signal))], options);
    return performance.now() - before;
  }));
  return { p50: times.sort((x, y) => x - y)[49], p99: times[98], backups };
}

test('a slow tail is cut, at the price of one backup per slow request', async t => {
  const alone = await load(20, { delayMs: 1000 });
  const hedged = await load(20, { delayMs: 40 });
  t.diagnostic(`alone p50 ${alone.p50.toFixed()} p99 ${alone.p99.toFixed()}, hedged p50 ${hedged.p50.toFixed()} p99 ${hedged.p99.toFixed()} ms, backups ${hedged.backups}`);
  assert.ok(alone.p99 >= 190);
  assert.ok(hedged.p99 < 150);
  assert.equal(hedged.backups, 5);
});

test('when everything is slow, mayHedge caps the extra load', async () => {
  assert.equal((await load(1, { delayMs: 40 })).backups, 100);
  let budget = 10;
  assert.equal((await load(1, { delayMs: 40, mayHedge: () => budget-- > 0 })).backups, 10);
});

test('mayHedge does not block the fallback after a failure', async () => {
  const calls = [source(5, 'down', { fails: true }), source(5, 'b')];
  assert.equal(await hedge(calls, { mayHedge: () => false }), 'b');
});

// setTimeout turns Infinity, NaN and huge values into 1 ms: an instant timeout or instant fan-out.
test('a delay the timer cannot hold is a RangeError and starts nothing', async () => {
  const a = source(5, 'a');
  for (const bad of [Infinity, NaN, -1, 2 ** 31]) {
    await assert.rejects(hedge([a], { delayMs: bad }), RangeError);
    await assert.rejects(hedge([a], { timeoutMs: bad }), RangeError);
  }
  assert.equal(a.signal, undefined);
});

test('no functions is a TypeError', async () => {
  await assert.rejects(hedge([]), TypeError);
  await assert.rejects(hedge(), TypeError);
});
