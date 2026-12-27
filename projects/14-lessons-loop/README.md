<!-- Copied from a note. Change the note, then run: node core/events.mjs readmes -->

# 14 Lessons Loop

A two-command CLI: record a lesson with a tag, then review. The second time a tag appears it becomes one line in RULES.md, with a suggested hook or test, or a louder sentence when it needs judgement.

**Pattern:** [Ledger](../README.md#eight-ways-skills-combine). **Check:** `node --test "projects/14-lessons-loop/*.test.mjs"` (6 tests)

## What it prints

```text
$ node projects/14-lessons-loop/lessons.mjs add --tag webhook --text "Read the raw body before you check the signature"
$ node projects/14-lessons-loop/lessons.mjs add --tag webhook --text "Check the signature on the raw body"
$ node projects/14-lessons-loop/lessons.mjs review
webhook (2)
  Read the raw body before you check the signature
  Check the signature on the raw body
promoted: webhook. Write a test, then delete the sentence and keep only a pointer to it.
```

## The skills and their jobs

| Step | Skill | Repo | What it did in this run |
|---|---|---|---|
| 1 | retro | [mattpocock/skills](https://github.com/mattpocock/skills) | Led to sample lessons from three notes and three environment suggestions |
| 2 | continuous-learning | [affaan-m/ECC](https://github.com/affaan-m/ECC) | Judged which lessons to keep, and reported its own deprecation |
| 3 | principle-encode-lessons-in-structure | [jiroamato/pstack](https://github.com/jiroamato/pstack) | Made `review` suggest a kind of check for each repeated lesson |

## The handover

1. Retro: the "What the build showed" parts of notes 03, 10 and 18 gave `weak-check`, `input-range` and `inherited-bug`, two lessons each. They became sample data in the tests.
2. Continuous-learning: keep `weak-check`, `inherited-bug` and the `Infinity`/`NaN` timer part of `input-range`. The URL fix looked one-off.
3. Principle: `review` now picks hook, test or judgement, and the tests were finished.

## Where they pull against each other

- Continuous-learning is deprecated in its own file in favour of `continuous-learning-v2`. It wants a Stop hook and saved skills under `~/.claude`, both left out.
- Retro wants a check for mechanical problems and keeps steering files small. The CLI still writes a rules line, so treat RULES.md as a to-do list for checks.
- The principle says to use only the structural fix when one exists. The CLI only suggests it: you write the check and shorten the line by hand.

## What the build showed

- Against the first version: the suggestion was always "a test or a hook". It is now a hook, a test, or an IMPORTANT line with the earlier failure.
- Tests went from 4 to 6, and all 6 pass. One covers the sample lessons, one the three kinds.
- The kind is a keyword guess on the lesson text, so it can be wrong.
- A test or hook line carries only the latest text. A judgement line also carries the first.
- Tags are yours to pick. Two different problems under one broad tag promote, and one problem under two tags never does.
- Retro's suggestions: add a guardrail (the folder is not a git repository), point to the notes folder by path, and use search tools after a compound shell command was refused.
- Could not run: `writing-for-agents` (no Skill tool), a person's approval of learned patterns, the Stop hook.

## Fits when

- The event runs long enough for the same mistake to come back.
- AI tools are allowed or encouraged, and agents need the same correction more than once.
- prior_work is extend or open, so lessons carry over from earlier code.

## What to type

Each line is its own message, in this order:

```text
/mattpocock-skills:retro what did <this build> teach us?
/ecc:continuous-learning which of these lessons is worth keeping?
/pstack:principle-encode-lessons-in-structure a lesson that came back twice becomes a check, not a sentence
```

`node projects/14-lessons-loop/lessons.mjs add --tag <tag> --text "<one sentence>"`, then `lessons.mjs review`.

[All examples](../README.md)
