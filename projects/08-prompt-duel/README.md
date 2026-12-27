<!-- Copied from a note. Change the note, then run: node core/events.mjs readmes -->

# 08 Prompt duel

A script grades two prompts on the same cases and says A, B, or too close to call. Making two candidates is easy. The judge stops you from believing a lead that chance explains.

**Pattern:** [Maker and judge](../README.md#eight-ways-skills-combine). **Check:** `node --test "projects/08-prompt-duel/*.test.mjs"` (10 tests)

## What it prints

```console
$ node projects/08-prompt-duel/duel.mjs
Invented sentences. Expected labels were written before any prompt ran. a and b are one real run each on model haiku, with no tool use. Exploratory run: do not quote its numbers (see EVAL.md).
A: PASS 11/12, missed: 8, false cancels: none
B: PASS 12/12, missed: none, false cancels: none
A wins 0, B wins 1, ties 11, p = 1.0000
verdict: too close to call
```

## The skills and their jobs

| Step | Skill | Repo | Job in this combo |
|---|---|---|---|
| 1 | arena | [jiroamato/pstack](https://github.com/jiroamato/pstack) | Frame a rubric, run two rival prompts on the same cases, pick a base |
| 2 | eval-harness | [affaan-m/ECC](https://github.com/affaan-m/ECC) | Write down cases, grader and pass mark, grade with code |
| 3 | eval-plan | [garrytan/gstack](https://github.com/garrytan/gstack) | Decide whether any number from the comparison may be quoted |

## The handover

1. arena wrote 12 caller sentences with expected labels (book, move, cancel, other), then ran each prompt once in its own haiku subagent. Real answers and both prompts went into `cases.json`.
2. eval-harness turned `duel.mjs` into the grader and added `EVAL.md`. A prompt passes with 11 of 12 correct and no false cancel.
3. eval-plan ran its free preregistration check on `EVAL.md`: incomplete, 0 of 9 sections. `EVAL.md` now opens with "Do not quote these numbers".
4. `node duel.mjs` prints the warning, pass or fail per prompt, wins, losses, ties, p and the verdict.

## Where they pull against each other

- arena wants a base. The sign test refuses a winner. B was taken as base on the rubric (12 against 11), and nothing was grafted from A.
- eval-harness wants the eval defined before the work. It was the second skill, so the pass mark came after the answers.
- eval-plan treats a quoted number as publishing. It needs a preregistration written before the run, which this order of skills never produced.
- arena asks for a judge from another model vendor. None was available.

## What the build showed

- A got 11 of 12 and missed one booking phrased as "the same thing she had". B got 12 of 12. Neither made a false cancel.
- One case differs, p = 1.0000: too close to call.
- 5 to 0 gives p = 0.0625, under 0.10 but below the 6 decisive cases rule. 6 to 1 gives p = 0.125 and also fails.
- The biggest flaw: prompt B and the hard cases were written together by the same author.
- Each subagent used about 10,500 tokens for a short prompt, so other instructions were probably loaded. Neither used a tool.
- Against the first version: caller labels replace support labels, real answers replace invented ones, and the tests went from 4 to 10.
- The new tests cover decoy answer sheets, bad input, duplicate ids, the winner's direction and the exit code.
- Could not run: arena's cross-judge, todolist and adapter file (read denied), eval-harness's `.claude/evals` files and pass@3, eval-plan's dry run, judge check and results check.
- gstack's onboarding, git migration and telemetry steps were left out because they write outside the project.

## What to type

Each line is its own message, in this order:

```text
/pstack:arena two prompts for <the job>: run both on the same cases, compare, pick the base
/ecc:eval-harness define the eval for the two prompts: cases, grader, pass mark
/gstack-eval-plan check this comparison before I quote a number from it
```

`node projects/08-prompt-duel/duel.mjs <cases.json>` names the winner, or says it is too close to call.

## Fits when

- medium is voice or agentic-web, where one prompt decides which action a sentence triggers.
- ai_tools is judged, or a judging criterion asks how you know the AI step works.

[All examples](../README.md)
