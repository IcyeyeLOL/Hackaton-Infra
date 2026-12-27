<!-- Copied from a note. Change the note, then run: node core/events.mjs readmes -->

# 09 Judge panel

Three model judges score a project, a script drops unsupported scores and ranks what to fix first, then one adversary attacks the scores.

**Pattern:** [Maker and judge](../README.md#eight-ways-skills-combine). **Check:** `node --test "projects/09-judge-panel/*.test.mjs"` (7 tests)

## What it prints

```console
$ node projects/09-judge-panel/panel.mjs
weighted total: 16.3 of 25
most disagreement: ai_tooling, four_days (spread 1)
fix first:
  1. real_problem (3.0 points to gain)
  2. ai_tooling (2.3 points to gain)
  3. runs (2.0 points to gain)
  4. four_days (1.3 points to gain)
```

## The skills and their jobs

| Step | Skill | Repo | What it made the run do |
|---|---|---|---|
| 1 | council | [affaan-m/ECC](https://github.com/affaan-m/ECC) | Write a position first, then one small-model subagent per judge |
| 2 | interrogate | [jiroamato/pstack](https://github.com/jiroamato/pstack) | One adversary; keep only findings a command shows |
| 3 | plan-ceo-review | [garrytan/gstack](https://github.com/garrytan/gstack) | Hold scope, review failure paths, then finish the script on request |

## The handover

1. The judges read `projects/05-mini-mcp-server` and their 12 scores go into `scores.json`, replacing the invented ones.
2. interrogate found no unsupported score. It found a wrong line range and two line counts off by one, now corrected.
3. plan-ceo-review ranked the advice: name the user and problem, record one real client, add a README. The entry was not changed.

## Where they pull against each other

- council is meant for decisions, not scoring. Its separate voices became the judges.
- interrogate and plan-ceo-review both say report only. Fixing was asked for separately.
- All three judges were one small model. Treat their agreement as one opinion.

## What the build showed

- Result: 16.3 of 25, fix first is the real problem (3.0 points to gain). The first version said 17.2 and "it runs".
- AI tooling and four days tie on disagreement (spread 1). The script now names both.
- The script now ranks every gap, drops evidence that names no file or command, and refuses bad weights. The check is a text pattern, not a fact check.
- Still true from the first version: blank evidence, scores outside 1 to 5, text scores, repeats and unknown criteria are dropped, and unscored criteria are named.
- Not run: the arena skill and adapter file, git worktrees and audit, gstack helpers and logs, the outside voice, an engineering review. The gate at the end of plan-ceo-review was not passed.

## What to type

Each line is its own message, in this order:

```text
/ecc:council score <entry> as three judges: sponsor engineer, design judge, founder
/pstack:interrogate attack these scores: which one does the evidence not support?
/gstack-plan-ceo-review hold scope: what on this fix-first list is worth doing before the deadline?
```

`node projects/09-judge-panel/panel.mjs <scores.json>` prints the total and what to fix first.

## Fits when

- A judging criterion rewards a working demo or a real user problem, and there are hours left to act on a ranking.
- ai_tools: judged, so evidence of AI tool use is worth scoring separately.
- medium: any, as long as the entry is files and commands a judge can read and run.

[All examples](../README.md)
