<!-- Copied from a note. Change the note, then run: node core/events.mjs readmes -->

# 21 Speed Gate

A benchmark gate that counts requests per status code with an old and a new parser and says FASTER, SLOWER or NOISE. The Vercel rules supply the change, the ECC loop supplies the discipline, and the pstack principle makes you say why the number is what it is.

**Pattern:** [Gate](../README.md#eight-ways-skills-combine). **Check:** `node --test "projects/21-speed-gate/*.test.mjs"` (5 tests)

## What it prints

```text
$ node projects/21-speed-gate/speed.mjs
built-in example, 200000 lines, 15 rounds a side, node v26.13.0
old median 70.9 ms (range 55.8 to 97.8), new median 18.1 ms
FASTER, 3.92x by medians
```

The times are from one computer. Yours will differ.

## The skills and their jobs

| Step | Skill | Repo | What it made the run do |
|---|---|---|---|
| 1 | vercel-react-best-practices | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills) | Read the `js-` rule files. Four apply: `js-hoist-regexp`, `js-combine-iterations`, `js-set-map-lookups`, `js-index-maps`. The code already followed them, so only its comment changed |
| 2 | benchmark-optimization-loop | [affaan-m/ECC](https://github.com/affaan-m/ECC) | Baseline, one change per round, a repeat of a small win, a ledger (`ledger.md`) |
| 3 | principle-explain-the-number | [jiroamato/pstack](https://github.com/jiroamato/pstack) | Decision written before timing, then each step of the old version timed |

## The handover

1. The rules give the starting `parse-fast.mjs`.
2. The loop keeps the answer as a hard constraint. Round 1 dropped `split` and scanned the whole log: 26.1 to 15.7 ms.
3. Round 2 swapped `matchAll` for an `exec` loop: 14.4 to 13.8 ms. Round 3 repeated it: 14.0 to 13.3 ms. Kept, although the gain is only about 4%.
4. The principle then asked why the result is what it is. A test now covers a line with two statuses, which the whole-log scan could have miscounted.

## Where they pull against each other

- The loop wants a success threshold from the user. Nobody could answer, so the run chose one: FASTER against the current winner.
- The loop says one hypothesis per variant. Step 1's starting version carries four rules at once, so its parts were only timed apart in step 3.
- The gate can say FASTER for a very small gain (round 2). The loop's repeat rule was needed before keeping it.
- The principle links a `benchmark-checklist` skill. It was not run, and no CPU profile or GC figures were taken.

## What the build showed

- Real run (200,000 lines, seed 42, 15 rounds a side, Node 26.13.0): old median 52.9 ms (range 43.8 to 68.6), new 14.5 ms. FASTER, 3.66x. The first version's note reported 2.05x.
- The first guess, that one `filter` per status code dominates, was wrong: 14.5 ms of about 61.
- The largest old step is a new RegExp and match per line: 30.0 ms (24.3 to 41.6). Hoisted it took 17.9 ms (16.4 to 49.4), so the saving is rough.
- Other old steps: split 2.8, filter and map 4.6, includes 4.6 ms.
- New version: 16.2 ms in the step timing, of which the bare regex scan is 7.6. The rest is presumably reading and counting the codes (not timed).
- Not done: independent acceptance on other input, and source control (no git here).

## What to type

Each line is its own message, in this order:

```text
/vercel-react-best-practices only the JavaScript performance rules, for <the hot function>
/ecc:benchmark-optimization-loop <file>: measure, change one thing, measure again
/pstack:principle-explain-the-number why is it <N> times faster?
```

`node projects/21-speed-gate/speed.mjs old.mjs new.mjs input.txt` times your old version against your new one. Each file exports one function that takes the text and gives back the answer. If the two answers differ, nothing is timed. Without files it runs the example.

## Fits when

- A judging criterion rewards performance, or asks for measured evidence behind a claim.
- prior_work is extend or open: there is an old version to keep and compare against.
- A submission item is a writeup or demo that states a speedup.

[All examples](../README.md)
