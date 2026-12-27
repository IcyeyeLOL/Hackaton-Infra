// hedge(): ask one source, ask the next if it is slow or fails, keep the first success, abort the rest.
// Use: import { hedge } from './hedge.mjs';
//   const get = url => async signal => {          // success = the fn resolves, so reject bad statuses
//     const res = await fetch(url, { signal });   // and read the body here, or timeoutMs does not cover it
//     if (!res.ok) throw new Error(`HTTP ${res.status}`);
//     return res.json();
//   };
//   await hedge([get(a), get(b)], { delayMs: 100, timeoutMs: 2000, mayHedge });
// Test: node --test "projects/18-hedged-request/*.test.mjs"
// Guide: README.md in this folder
//
// WARNING: hedge only reads and repeatable calls. Never one that charges money, sends a message
// or places a phone call: more than one call can run, and aborting does not undo what already happened.
//
// Load: set delayMs near the measured p95, so about 1 request in 20 hedges. When everything is slow,
// every request hedges: pass a mayHedge() shared by all requests that returns false once your extra-load
// budget is spent. It limits only slow-call hedges, a failure still moves on to the next fn.

const MAX_TIMER = 2 ** 31 - 1;

// Each fn must pass its AbortSignal on to its own I/O, or a loser keeps running.
export async function hedge(fns, { delayMs = 100, timeoutMs, signal, mayHedge = () => true } = {}) {
  if (!Array.isArray(fns) || fns.length === 0) throw new TypeError('hedge needs a non-empty array of functions');
  for (const ms of [delayMs, timeoutMs ?? 0])
    if (!(ms >= 0 && ms <= MAX_TIMER)) throw new RangeError(`delayMs and timeoutMs must be 0 to ${MAX_TIMER}`);
  signal?.throwIfAborted();

  return new Promise((resolve, reject) => {
    const running = new Set();
    const errors = [];
    let started = 0, failed = 0, done = false, delay, deadline;

    // The one way out. The winner has left `running` by now, so it is never aborted.
    const finish = (settle, outcome, abortReason) => {
      done = true;
      clearTimeout(delay);
      clearTimeout(deadline);
      signal?.removeEventListener('abort', onAbort);
      for (const controller of running) controller.abort(abortReason);
      settle(outcome);
    };
    const stop = reason => finish(reject, reason, reason);
    const onAbort = () => stop(signal.reason);

    const startNext = () => {
      clearTimeout(delay);
      const i = started++;
      const controller = new AbortController();
      running.add(controller);
      if (started < fns.length) delay = setTimeout(() => { if (mayHedge()) startNext(); }, delayMs);
      new Promise(answer => answer(fns[i](controller.signal))).then(
        value => {
          if (done) return;
          running.delete(controller);
          finish(resolve, value);
        },
        error => {
          if (done) return;
          errors[i] = error;
          if (++failed === fns.length) finish(reject, new AggregateError(errors, 'every call failed'));
          else if (started < fns.length) startNext();
        });
    };

    signal?.addEventListener('abort', onAbort, { once: true });
    // Not AbortSignal.timeout(): its timer would not keep the process alive.
    if (timeoutMs !== undefined)
      deadline = setTimeout(() => stop(new DOMException('hedge timed out', 'TimeoutError')), timeoutMs);
    startNext();
  });
}
