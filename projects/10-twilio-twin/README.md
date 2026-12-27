<!-- Copied from a note. Change the note, then run: node core/events.mjs readmes -->

# 10 Twilio Twin

A small POST /voice handler plus a fake Twilio that signs a call, posts it and reads back what the caller would hear. The twin gives you something to test against, TDD proves the tests can fail, and the security review covers what a happy path misses.

**Pattern:** [Twin](../README.md#eight-ways-skills-combine). **Check:** `node --test "projects/10-twilio-twin/*.test.mjs"` (26 tests)

## What it prints

`demo.mjs` lets the fake Twilio call three times, all on this computer:

```console
$ node projects/10-twilio-twin/demo.mjs
1. the caller hears "How can I help?", then Twilio listens for speech
2. the caller hears "You said: Tuesday at three", then Twilio listens for speech
3. a forged signature gets status 403
```

## The skills and their jobs

| Step | Skill | Repo | What it made the run do |
|---|---|---|---|
| 1 | digital-twin | [garrytan/gstack](https://github.com/garrytan/gstack) | Fail closed outside loopback, pin a webhook contract file, run its receipt script |
| 2 | test-driven-development | [obra/superpowers](https://github.com/obra/superpowers) | Replace the handler with a stub, watch new tests fail, write it again |
| 3 | security-review | [affaan-m/ECC](https://github.com/affaan-m/ECC) | Review the handler and fix four faults, each shown by a failing test first |

## The handover

1. digital-twin rewrote `twin.mjs`: plain http on loopback only, no credentials in the URL, no redirects, and a contract check on each webhook. 9 tests passed. The receipt read `pass`, `scenarios=7/7 twins=1 violations=0 parity=local-only`.
2. TDD added `app.test.mjs` next to the twin tests. Against the stub 20 of 22 failed; the 2 that passed test only the twin's guards. The new handler passed all 22. It also drops XML control characters, takes `PORT` and prints its address.
3. security-review added 4 tests, all 4 failed, the fixes followed, and 26 of 26 passed.

## Where they pull against each other

- digital-twin is not done until its receipt passes, TDD only needs the ordinary runner. Both ran in step 1. The receipt was not rerun after steps 2 and 3, so it does not cover the final handler.
- Its server rules (idle timer, `TWIN_READY`, 422 or 501 answers) assume your code calls the service. Twilio calls you, so the fake is a client and those were not applied.
- TDD says not to look at old code. It had already been read in step 1, so the rewrite was not blind.

## What the build showed

- Against the first version: a contract file and a second test file are new, and tests went from 7 to 26.
- An unsigned upload cut off halfway raised an unhandled rejection, which would stop the server. The first handler read the body the same way.
- A trailing slash on `PUBLIC_URL` rejected valid calls, an `http://` public URL was accepted, and U+FFFE and U+FFFF reached the TwiML. All fixed.
- Both known signature vectors (token 12345, the mycompany.com URL) match the app and the twin. They share an algorithm, so only the fixed vectors show that either one is right.
- Behind a tunnel or proxy the app must check the public URL Twilio called, not the local one. A test signs the local URL and gets 403.
- ECC's security-review has no section on webhook signatures (its signature items are wallets and file magic bytes). The check came from the brief.
- Could not run: receipt `verify` and `summarize` (no git, so the `--advisory` pass is provisional), gstack onboarding and telemetry (they write outside the project), the rename to `old-app.txt` and reading `writing-good-tests.md` (permission refused).
- Not done: rate limiting, replay protection, tests for repeated form keys, a live call from Twilio.

## What to type

Each line is its own message, in this order:

```text
/gstack-digital-twin fake <the outside service> locally for <the webhook>, loopback only, synthetic token
/superpowers:test-driven-development the handler for <the webhook>: tests first, show me them failing
/ecc:security-review <app file>, and check the webhook signature against the public URL
```

`node projects/10-twilio-twin/app.mjs` starts the app, with `TWILIO_AUTH_TOKEN` and `PUBLIC_URL` set. The tests need neither.

## Fits when

- The medium is voice, and the webhook must work before a phone number, account or tunnel exists.
- Judging rewards technical execution or reliability, such as refusing forged requests.
- The submission asks for code that judges can run without live credentials.

[All examples](../README.md)
