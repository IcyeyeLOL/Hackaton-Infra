<!-- Copied from a note. Change the note, then run: node core/events.mjs readmes -->

# 23 Voice Intent

A parser for an appointment line (book, move, cancel, hours, person): rules first, an injected model only when the rules are unsure, one gate for both answers. The hybrid pattern decides who parses, the glossary shows where the code disagrees with the words, and boundary discipline checks what comes in from outside.

**Pattern:** [Detective](../README.md#eight-ways-skills-combine). **Check:** `node --test "projects/23-voice-intent/*.test.mjs"` (7 tests)

## What it prints

`demo.mjs` reads four sentences with rules only:

```console
$ node projects/23-voice-intent/demo.mjs
Um, can I book Tuesday at 3?
  book, tuesday, 15:00
Move me from Monday to Friday at 10
  move, friday, 10:00
I don't want to cancel
  hand over: rules unsure and no model
Can I talk to a person?
  hand over: caller asked for a person
```

## The skills and their jobs

| Step | Skill | Repo | Job in this combo |
|---|---|---|---|
| 1 | regex-vs-llm-structured-text | [affaan-m/ECC](https://github.com/affaan-m/ECC) | Rules first, score the doubt, model for the rest |
| 2 | domain-modeling | [mattpocock/skills](https://github.com/mattpocock/skills) | `GLOSSARY.md`: one meaning per term, checked against the code |
| 3 | principle-boundary-discipline | [jiroamato/pstack](https://github.com/jiroamato/pstack) | Check transcript and model answer where they enter |

## The handover

1. The hybrid pattern made confidence a score with named doubts (threshold 0.95, was a fixed 0.9 or 0.4) and asked for edge cases: ten new messy sentences went into the tests.
2. domain-modeling read the code against the glossary. "Request" merged into "Intent" (six terms), and names in the code that used avoided words were changed.
3. Boundary discipline put the transcript check beside `accept`, the gate for model answers, and led to tests with wrongly shaped input.

## Where they pull against each other

- The ECC skill's decision tree sends free-form, highly variable text straight to a model, and caller speech can be that. The brief asked for rules first, so measure this choice on real calls.
- Boundary discipline says not to re-check internal values. Rule results still pass the same gate as model answers, as the brief requires, and it catches impossible times such as "at 45".

## What the build showed

- Of the ten new sentences, 5 needed the model: a negation, a mid-sentence day change, two with no intent word, and "9 or maybe 10". One with two requests escalated without it. They were picked to be messy, so this is not a real-world rate.
- "I don’t want to cancel" with a curly apostrophe was accepted as a cancel. Fixed.
- "Move my Monday appointment" made Monday the new day with full confidence, against the glossary. It now goes to the model.
- A list such as `['book']` could pass as an intent, and a `null` answer was reported as a failed call. Both are now rejected properly.
- Still wrong: "I need to change my number" reads as move (day and time come back missing), and spoken "three thirty" is not parsed.
- Still open: "move my appointment at 3" takes 3 as the new time, "6 pm" is accepted on a 9 to 5 line, and very long transcripts are not capped.
- Two requests in one sentence escalate without asking the model, since one result cannot hold two.
- Not run: a real model (the tests use a stub). Nobody could answer the glossary question about a move's day, so the brief decided it.

## What to type

Each line is its own message, in this order:

```text
/ecc:regex-vs-llm-structured-text <these sentences>: which ones need a model?
/mattpocock-skills:domain-modeling one word, one meaning, for <this phone line>
/pstack:principle-boundary-discipline the model's answer is outside input: check it in one place
```

It is a module, `projects/23-voice-intent/intent.mjs`. Keep `GLOSSARY.md` next to it.

## Fits when

- The medium is voice: callers speak free sentences that must become one of a few actions.
- AI tools are allowed or encouraged, and a model call on every turn costs too much or is too slow.
- A judging criterion rewards reliability: unclear or unexpected input goes to a person instead of triggering an action.

[All examples](../README.md)
