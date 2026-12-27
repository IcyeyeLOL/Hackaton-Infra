<!-- Copied from a note. Change the note, then run: node core/events.mjs readmes -->

# 24 Call Flow Walker

A call flow written as JSON, a walker that reports broken states, and a `--script` mode that prints the calls to read aloud. The state model makes graph faults checkable, the throwaway-prototype skill asks for something you can push through by hand, and the click path trace catches what the graph checks miss.

**Pattern:** [Twin](../README.md#eight-ways-skills-combine). **Check:** `node --test "projects/24-call-flow-walker/*.test.mjs"` (6 tests)

## What it prints

A flow with mistakes in it, and the first call of a good one to read aloud:

```console
$ node projects/24-call-flow-walker/flow.mjs projects/24-call-flow-walker/flow-bad.json
missing target: greet cancel -> confirmCancle
no unknown handler: askDay
no silence handler: askTime
no way out: confirmBook
...
$ node projects/24-call-flow-walker/flow.mjs --script
Call 1
  Line: Book, cancel, or hours?
  You:  book
  Line: Which day?
  You:  day
  Line: What time?
  You:  time
  Line: Shall I book it?
  You:  yes
  Line: You are booked. Goodbye.
  Ends with: goodbye
...
```

## The skills and their jobs

| Step | Skill | Repo | Job in this combo |
|---|---|---|---|
| 1 | principle-model-the-domain | [jiroamato/pstack](https://github.com/jiroamato/pstack) | Name the states, the events and what can never happen |
| 2 | click-path-audit | [affaan-m/ECC](https://github.com/affaan-m/ECC) | Trace every path, then plant faults the walker must find |
| 3 | prototype | [mattpocock/skills](https://github.com/mattpocock/skills) | Read one path in a throwaway walker and fix what feels wrong |

## The handover

1. The domain principle kept the data shape and showed that `confirmBook`, `confirmCancel` and `hours` had no "person" event. All three got one.
2. click-path-audit traced the routes. `flow-bad.json` gained a missing `unknown` handler in `askDay`, and its test now checks the exact fault list.
3. prototype built a throwaway HTML walker. Reading "hours, then book" showed that the caller was sent to a person, so `hours` now takes "book" and "cancel". The HTML was deleted.

## Where they pull against each other

- prototype wants a clickable HTML page and no tests. The brief wants a Node command with tests, so the page was only a throwaway and `flow.mjs` stayed.
- click-path-audit is written for click handlers and shared state stores. A JSON flow has neither, so only the habit of checking each result against its promise carried over.
- prototype keeps its page on a throwaway branch, while this run was told to keep only `flow.mjs` as the walker.

## What the build showed

- Found later, while collecting what every example prints: without a file it crashed. Now it walks the good flow, with a test.
- Against the first version: 5 tests instead of 4, and `--script` prints 15 calls.
- `flow-bad.json` prints 15 fault lines, because one broken link or dead end makes later states unreachable. Fix the first fault and rerun.
- Still true: a silent caller can loop forever while other exits exist. The walker reports it as "silence loops forever".
- `--script` never says "no" at either confirmation, or "yes" after the hours, because it drops moves back to a visited state. Try those by hand.
- Still true: "You are booked" is only a sentence. Nothing in the model books anything, so test the real action separately.
- Still true: going to a person after one silence is harsh. A retry count would need state this model does not hold.
- Not run: the state store map and parallel agents (no app UI), opening the HTML page (no browser), and the throwaway branch (no git).

## What to type

Each line is its own message, in this order:

```text
/pstack:principle-model-the-domain a phone call as states and events
/ecc:click-path-audit trace every path through <the flow>
/mattpocock-skills:prototype a throwaway walker: does this flow feel right out loud?
```

`node projects/24-call-flow-walker/flow.mjs <flow.json> --script` prints every route as a script to read aloud.

## Fits when

- The medium is voice, and the entry is a phone flow with several branches.
- A judging criterion rewards reliability: no dead ends, and a way to reach a person.
- The submission asks for a demo, and the printed calls can serve as its rehearsal script.

[All examples](../README.md)
