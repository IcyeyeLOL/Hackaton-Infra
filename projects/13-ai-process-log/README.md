<!-- Copied from a note. Change the note, then run: node core/events.mjs readmes -->

# 13 AI Process Log

A small CLI that keeps one TSV row per decision, each with evidence, a goal and a check, and turns the rows into AI_PROCESS.md for judges.

**Pattern:** [Ledger](../README.md#eight-ways-skills-combine). **Check:** `node --test "projects/13-ai-process-log/*.test.mjs"` (4 tests)

## What it prints

`node projects/13-ai-process-log/log.mjs report --log projects/13-ai-process-log/sample-log.tsv` writes a page for the judges. For the sample log it begins like this:

```text
# How AI tools built this

12 decisions, 6 checked, 1 thrown away, 5 open.

## Which tool did what
- Claude Code: 12
```

Below that stand every decision with its evidence, what was checked and what was thrown away.

## The skills and their jobs

| Step | Skill | Repo | What it made the run do |
|---|---|---|---|
| 1 | show-me-your-work | [jiroamato/pstack](https://github.com/jiroamato/pstack) | Use its columns, never edit a row, correct a wrong row with a new one |
| 2 | retro | [mattpocock/skills](https://github.com/mattpocock/skills) | Turn the run's mistakes into four proposals, logged as rows |
| 3 | karpathy-guidelines | [multica-ai/andrej-karpathy-skills](https://github.com/multica-ai/andrej-karpathy-skills) | Write failing tests first, state the assumption, give every row a goal and a check |

## The handover

1. The log skill set the format. Against the first version: `tool` moved to the end, `--log` chooses the file, `INCONCLUSIVE` counts as open, and `start` rows are not counted. The sample log was started again with `log.mjs add`.
2. Three `file:line` pointers in those rows were wrong. A later row corrects them.
3. The retro added four proposals to the same log: check that pointers resolve, log at the moment of the decision, run the tests automatically, use literal shell paths. None was built.
4. The guidelines added `goal` and `check` columns. `add` now refuses a row without evidence, goal or check, and the report shows both new cells.
5. A new test reads `sample-log.tsv` and fails if any row has an empty cell.

## Where they pull against each other

- The log skill has six columns. The project adds `tool`, `goal` and `check` after them.
- The log is append only, but the new columns had to reach old rows. Eleven rows were filled in by hand once. Their other cells and times are unchanged, and a row records the edit.
- The retro says to build a check for a mechanical mistake. Here its findings only went into the log, so the pointer check is still a proposal.

## What the build showed

- Four tests failed before the last change and all four passed after it.
- `sample-log.tsv` holds 12 real rows. Rows with nothing to prove them say "none".
- The first six rows were written within one second, so their times are not decision times. Log as you go.
- A `tool` or `check` cell is only as honest as what you type. Nothing verifies it.
- Could not run: the review by another vendor's model (no Agent tool), the transcript audit and transcript reading (under `.claude`, off limits), and `writing-for-agents` (Skill tool disabled).

## What to type

Each line is its own message, in this order:

```text
/pstack:show-me-your-work keep the log for <this build>
/mattpocock-skills:retro after <the build>: what should change in how we work?
/andrej-karpathy-skills:karpathy-guidelines every row needs a goal and the check that proved it
```

`node projects/13-ai-process-log/log.mjs add --what .. --why .. --tool .. --evidence .. --goal .. --check ..` adds a row, `log.mjs report` writes the page for judges.

## Fits when

- ai_tools is judged, and the submission asks the repository to show how AI was used.
- The medium is any and the build is long enough that you will forget why you chose things.

[All examples](../README.md)
