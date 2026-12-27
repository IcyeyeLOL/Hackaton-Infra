<!-- Copied from a note. Change the note, then run: node core/events.mjs readmes -->

# 19 Ship Gate

A gate that runs your checks side by side, stores each result with a hash of its inputs, and prints GO or NO-GO with one evidence line per check. The skills give the rule (fresh evidence), a build-and-check loop and the habit of checking the gate itself.

**Pattern:** [Gate](../README.md#eight-ways-skills-combine). **Check:** `node --test "projects/19-ship-gate/*.test.mjs"` (8 tests)

## What it prints

Fresh evidence means GO. After somebody changes a file the same evidence is stale, and that means NO-GO:

```text
$ node projects/19-ship-gate/gate.mjs
PASS twilio-app-tests: exit 0, "pass 17", inputs d49df0e2db4d, 251 ms, at 2026-12-27T21:59:07.699Z
PASS twilio-twin-tests: exit 0, "pass 9", inputs 416062b5c38c, 176 ms, at 2026-12-27T21:59:07.631Z
GO
$ node projects/19-ship-gate/gate.mjs --status
STALE twilio-app-tests: exit 0, "pass 17", inputs a74f43846680, 190 ms, at 2026-12-27T19:19:12.965Z
STALE twilio-twin-tests: exit 0, "pass 9", inputs 65ac1923ebbf, 137 ms, at 2026-12-27T19:19:12.918Z
NO-GO
```

## The skills and their jobs

| Step | Skill | Repo | What it made the run do |
|---|---|---|---|
| 1 | verification-before-completion | [obra/superpowers](https://github.com/obra/superpowers) | Name the commands that prove project 10 is done and run them fresh |
| 2 | build-check | [garrytan/gstack](https://github.com/garrytan/gstack) | Try its check picker, which stopped: no git repository |
| 3 | principle-prove-it-works | [jiroamato/pstack](https://github.com/jiroamato/pstack) | Compare each check with what it really loads, and test the checker |

## The handover

1. Verification turned the claim "project 10 is done" into `gate.config.json`: one check for the app tests, one for the twin tests, each with `name`, `cmd` (array) and `inputs` (files). The first version checked only the gate itself.
2. `node gate.mjs` ran both: GO, 17 and 9 tests passed.
3. build-check's `detect` exited 3 with `not inside a git repository`. The gate's 5 tests and the gate were run directly and were green, so nothing changed. That is not a gstack `READY_FOR_SHIP`.
4. Prove-it-works added 3 tests, saw all 3 fail, then fixed the gate and the config.

## Where they pull against each other

- build-check says never to invent a command the repo does not declare, and it needs git to read them. Without git, the commands run by hand are your own evidence, not its status.
- verification-before-completion asks for a fresh run. `node gate.mjs --status` runs nothing and only trusts a result whose input hash still matches, so quote a fresh run when you claim done.

## What the build showed

- The app check did not hash the contract schema, which the app tests load through `twin.mjs`. A changed schema left it PASS. The schema is now listed.
- A test file with only skipped tests, or with no tests, passed. Both are now ZERO-RUN. Empty files are spotted from Node's default output format.
- A pattern that matches nothing is still ZERO-RUN, and a failing file is still FAIL when the gate runs inside `node --test`, because the gate removes `NODE_TEST_CONTEXT`.
- Final run: 8 of 8 gate tests passed, and the gate said GO (17 and 9 passed).
- A hash still covers only the files you list. GO says nothing about real Twilio.
- Not run: build-check's loop and status (no git), the red-green cycle and a requirements checklist in step 1.

## What to type

Each line is its own message, in this order:

```text
/superpowers:verification-before-completion what counts as fresh proof before I say <project> is done?
/gstack-build-check run the checks until they are green
/pstack:principle-prove-it-works does each check touch the real thing?
```

`node projects/19-ship-gate/gate.mjs <gate.config.json>` answers GO or NO-GO, `--status` reads the last run.

## Fits when

- medium: any, where the project has commands that can show it works.
- judging criterion: the submission has to run, and you want one evidence line per claim.
- submission item: a demo video or live link, so you run the gate right before recording or sending.

[All examples](../README.md)
