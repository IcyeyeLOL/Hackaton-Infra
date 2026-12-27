<!-- Copied from a note. Change the note, then run: node core/events.mjs readmes -->

# 11 Demo Tape

A fetch-like wrapper that records API answers to disk and replays them with the network off. The cache skill gives the key and file layout, digital-twin says what may be saved, and the idempotency principle finds what breaks when a call runs twice.

**Pattern:** [Twin](../README.md#eight-ways-skills-combine). **Check:** `node --test "projects/11-demo-tape/*.test.mjs"` (8 tests)

## What it prints

`demo.mjs` records one answer, cuts the network and asks again:

```console
$ node projects/11-demo-tape/demo.mjs
tape: recorded 445e7347a858
online:  sunny, 21 degrees
tape: replayed a RECORDED answer 445e7347a858
offline: sunny, 21 degrees
```

## The skills and their jobs

| Step | Skill | Repo | Job in this combo |
|---|---|---|---|
| 1 | digital-twin | [garrytan/gstack](https://github.com/garrytan/gstack) | A strict local stand-in for the JSON API, inside the test file |
| 2 | content-hash-cache-pattern | [affaan-m/ECC](https://github.com/affaan-m/ECC) | One JSON file per request hash, damaged files handled, record and replay logged |
| 3 | principle-make-operations-idempotent | [jiroamato/pstack](https://github.com/jiroamato/pstack) | Prove that reruns and half-finished writes leave good files |

## The handover

1. digital-twin turned the test server into a twin: loopback only, a synthetic `sk_test_` key, 422 and 501 problem JSON, idle exit, receipt observations when a runner asks. One rejection test was added. The recorder did not change.
2. The cache pattern changed the recorder: a damaged tape now says to record again, and each record and replay prints a line. The same edit fixed a bug where a recorded 204 could not replay.
3. The idempotency principle changed no code. It added a test of 8 leftover states: a `.tmp` cut at four lengths, with and without an older tape.

## Where they pull against each other

- The cache pattern reprocesses a damaged file. Replay must not touch the network, so it throws and asks for a new recording.
- The cache pattern keys on file content. This keys on the request, so a changed answer upstream never invalidates a tape.
- The cache pattern warns against data that must be fresh. A tape serves old answers on purpose.
- digital-twin wants synthetic keys. A demo tape is recorded with your real key, so only the response is kept.
- digital-twin requires a `gstack-e2e-receipt` run before the work counts as complete. It needs a git repository, so that gate is **not met**.

## What the build showed

- 8 tests, 8 passed. The first version had 5.
- Also not done here: contract files under `tests/contracts/` (the contract is inline), and the gstack preamble's markers, telemetry and migration (outside the project).
- Writes to one tape run one at a time inside a process, so eight parallel recordings succeed.
- Two processes recording one request share a `.tmp` name and could fail or damage the tape. Not tested.
- The crash states are simulated. No process was killed and power loss was not tried.
- Recording again while the API is failing replaces a good tape with the error answer.
- A replayed answer carries `x-tape: replayed` and logs "RECORDED". **If you replay in a demo, tell the judges it is recorded.**
- Limits: the response body is saved whole (check it for personal data before sharing the folder), headers are not part of the key, only string or URLSearchParams bodies.

## What to type

Each line is its own message, in this order:

```text
/gstack-digital-twin a local stand-in for <the API> so the recorder can be tested without the network
/ecc:content-hash-cache-pattern store each recorded answer under a hash of the request
/pstack:principle-make-operations-idempotent recording twice, or crashing halfway, must leave good files
```

It is a module: import `createTape` from `projects/11-demo-tape/tape.mjs`.

## Fits when

- The medium is voice, web or agentic-web and the live demo calls a remote API that a network drop, rate limit or quota could stop.
- A judging criterion rewards a working live demo, or a submission item requires the app to run for judges, and you can say the answer is recorded.
- Prior work is none: the recorder is small enough to write again inside the event window.

[All examples](../README.md)
