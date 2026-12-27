<!-- Copied from a note. Change the note, then run: node core/events.mjs readmes -->

# 18 Hedged request

`hedge(fns, { delayMs, timeoutMs, signal, mayHedge })` starts one call, starts the next if the first is slow or fails, returns the first success and aborts the rest. One skill settles the design, one forces tests first, one checks the slow tail and the load.

**Warning:** hedge only reads and calls that are safe to repeat. Never one that charges money, sends a message or places a phone call.

**Pattern:** [Parallel lanes](../README.md#eight-ways-skills-combine). **Check:** `node --test "projects/18-hedged-request/*.test.mjs"` (16 tests)

## What it prints

`demo.mjs` has a first source that hangs:

```console
$ node projects/18-hedged-request/demo.mjs
source 1 is asked
source 2 is asked
source 1 is stopped
you get the answer of source 2
```

## The skills and their jobs

| Step | Skill | Repo | Job in this combo |
|---|---|---|---|
| 1 | `architect` | [jiroamato/pstack](https://github.com/jiroamato/pstack) | Settle signature, errors and abort rules before code |
| 2 | `test-driven-development` | [obra/superpowers](https://github.com/obra/superpowers) | Failing tests before code |
| 3 | `latency-critical-systems` | [affaan-m/ECC](https://github.com/affaan-m/ECC) | Percentiles, behavior under load, no unmeasured speed claim |

## The handover

1. `architect` traced the one importer (the test), fixed the signature, errors and abort rules, and compared one promise with callbacks against a `Promise.race` loop. The first won. The old module was set aside.
2. TDD wrote 12 tests against an empty stub, saw all 12 fail, wrote the module until all 12 passed, then deleted the old one.
3. The latency skill added 4 tests. Two failed first (load budget, bad delays), then all 16 passed.

## Where they pull against each other

- TDD asks for one test and one cycle at a time. The request was test file first, so the 12 tests went in as one batch.
- TDD says not to keep old code as reference. `architect` had already read it while tracing, so this was not a blind rewrite.
- The latency skill adds protection under load that the settled signature lacked. `mayHedge` was added as an option, so the earlier calls still work.

## What the build showed

- Simulated sources, 100 requests at once, 5 of them taking 200 ms, `delayMs` 40: p99 went from 214 ms to 61 ms, p50 from 14 ms to 15 ms, for 5 extra calls. p95 and real network traffic were not measured.
- With every request slow, hedging made 100 extra calls for 100 requests. A shared `mayHedge` budget of 10 cut that to 10.
- `Infinity` or `NaN` as a delay makes a Node timer fire after 1 ms. Both now throw `RangeError`.
- The old usage example treated a fast HTTP error response as a success. The new one rejects bad statuses and reads the body inside the function.
- New against the first version: `mayHedge`, the range check, and losers receiving the timeout or caller abort reason.
- Still true: aborting a loser must not start the next call (tested), and a loser stops only if your function passes the signal to its own request.
- The first version's test for two answers in the same tick was not carried over.
- Not run: `arena` and subagents (design too small), live readbacks (nothing deployed).

## What to type

Each line is its own message, in this order:

```text
/pstack:architect <the function>: settle the signature before any code
/superpowers:test-driven-development <the function>: tests first, show me them failing
/ecc:latency-critical-systems <file>: what does this do to the slowest calls?
```

It is a module: import from `projects/18-hedged-request/hedge.mjs`.

## Fits when

- medium is voice, web or agentic-web, and a person waits on a read that is sometimes slow and safe to repeat
- a judging criterion rewards responsiveness or reliability
- prior_work is generic or open, so a small reusable helper can be brought in

[All examples](../README.md)
