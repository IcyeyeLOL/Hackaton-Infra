<!-- Copied from a note. Change the note, then run: node core/events.mjs readmes -->

# 25 Plain Spec

One skill interviews you, a second writes checkable criteria, a third rewrites the spec in plain English. A script then lists what is still unfinished. The example feature is a one-day tool reservation in an invented tool library.

**Pattern:** [Relay](../README.md#eight-ways-skills-combine). **Check:** `node --test "projects/25-plain-spec/*.test.mjs"` (6 tests)

## What it prints

```console
$ node projects/25-plain-spec/spec-check.mjs projects/25-plain-spec/spec.md
spec.md: 7 fault(s)
  line 114: open: How many reservations may one person have at once?
  line 115: open: Can a member reserve a tool for today after noon?
  line 116: open: How do volunteers sign in?
  line 117: open: How does a member first get the personal link?
  line 121: open: What does the member's page show if volunteers have set no code for today?
  line 122: open: Can a member cancel a reservation?
  line 123: open: Does Shedkeep show a late tool as free or taken until somebody returns it?
```

## The skills and their jobs

| Step | Skill | Repo | Job in this combo |
|---|---|---|---|
| 1 | interview | [23jmo/jmo-skills](https://github.com/23jmo/jmo-skills) | Ask the non-obvious questions, then write `first-draft.md` |
| 2 | intent-driven-development | [affaan-m/ECC](https://github.com/affaan-m/ECC) | Turn decisions into acceptance criteria with a way to check each |
| 3 | ste | [23jmo/jmo-skills](https://github.com/23jmo/jmo-skills) | Rewrite `spec.md` so a newcomer can follow it |

## The handover

1. interview asked 6 questions, then 5. In the Claude app you click the answers. This run had no person in it, so they came as numbered lists and a stand-in answered. The draft had 8 criteria, 2 assumptions and 7 open questions.
2. intent-driven-development wrote `spec.md` with 7 criteria, each with a verification method, and marked 4 questions as blocking.
3. ste put the purpose first, numbered the borrowing steps and defined terms. Then came the checker and tests.

## Where they pull against each other

- interview wants to go on until complete and save to `.plans/`. This run allowed two rounds and named another path.
- intent-driven-development suggests a full brief for security matters, such as a link without password. Quick capture was asked for.
- A clean spec and an honest one differ. The limit per person belongs to the volunteers, so it stays open and the checker exits 1.

## What the build showed

- `first-draft.md` has 17 faults: 8 open, 8 without a check, 1 unexplained short form. `spec.md` has 7, all open.
- Round two caught that a forgotten "I have it" tap would free a taken tool. A noon conflict surfaced only while writing, and is still open.
- The first test run failed once: an empty bold Verification line counted as filled. Fixed, then 6 of 6 passed.
- Measured afterwards: ste changed neither what the checker finds (7 before, 7 after) nor the length of the sentences (10.6 words on average before, 10.9 after). It changed the order and explained the terms. Nobody new has read the spec yet.
- The list first showed only the last question of a line. No test noticed, reading the output did. Now it shows the first one.
- No criterion was checked, as nothing is built.

## What to type

Each line is its own message, in this order:

```text
/jmo-workflow:interview <one feature>, save the spec as <folder>/first-draft.md
/ecc:intent-driven-development <folder>/first-draft.md: write spec.md, quick capture criteria
/jmo-workflow:ste <folder>/spec.md: <reader> must understand it on the first read
```

Then run `node projects/25-plain-spec/spec-check.mjs <spec.md>` and answer or keep what it lists.

## Fits when

- a submission item is a written spec that judges read without you, and ai_tools are allowed.

[All examples](../README.md)
