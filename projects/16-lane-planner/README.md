<!-- Copied from a note. Change the note, then run: node core/events.mjs readmes -->

# 16 Lane planner

A script that reads a task list with owners, files and blockers, then prints which tasks can start together and which would edit the same path. The task graph says what is unblocked, and the two other skills say what is safe to run side by side.

**Pattern:** [Parallel lanes](../README.md#eight-ways-skills-combine). **Check:** `node --test "projects/16-lane-planner/*.test.mjs"` (8 tests)

## What it prints

```console
$ node projects/16-lane-planner/lanes.mjs
Wave 1: start together
  lane-plan (main), edits only projects/16-lane-planner/tasks.json
Wave 2: start together
  lane-code (agent-code), edits only projects/16-lane-planner/lanes.mjs
  lane-tests (agent-tests), edits only projects/16-lane-planner/lanes.test.mjs
Wave 3: start together
  lane-verify (main), edits only projects/16-lane-planner/lanes.mjs, projects/16-lane-planner/lanes.test.mjs
Overlaps:
  lane-code and lane-verify share projects/16-lane-planner/lanes.mjs: run one after another (needs already orders them)
  lane-tests and lane-verify share projects/16-lane-planner/lanes.test.mjs: run one after another (needs already orders them)
```

## The skills and their jobs

| Step | Skill | Repo | What it made the run do |
|---|---|---|---|
| 1 | `dispatching-parallel-agents` | [obra/superpowers](https://github.com/obra/superpowers) | Split the rebuild into independent areas and write them as `tasks.json` |
| 2 | `principle-separate-before-serializing-shared-state` | [jiroamato/pstack](https://github.com/jiroamato/pstack) | Check each shared file: split it or put its writers in order |
| 3 | `implement-spec` | [mattpocock/skills](https://github.com/mattpocock/skills) | One subagent per unblocked lane, two at once, then a check |

## The handover

1. Step 1 left four tasks: `lane-plan`, then `lane-code` and `lane-tests` together, then `lane-verify`. It replaced the first version's sample app tasks, and the sample file test changed with it. No agents were started in this step.
2. Step 2 changed nothing. `lanes.mjs` and `lanes.test.mjs` each had two writing tasks, already ordered by `needs`.
3. Step 3 gave `lane-code` and `lane-tests` to one haiku subagent each, limited to one file. The main session did `lane-verify`.
4. `lane-code` left `lanes.mjs` unchanged. `lane-tests` added a command line test, taking the count from 7 to 8. All 8 passed.

## Where they pull against each other

- `dispatching-parallel-agents` wants independent areas. Code and tests share no file but do share behaviour, so they ran side by side only because the interface was already fixed.
- `implement-spec` asks each implementer to use `tdd`. With tests and code in separate lanes, one agent cannot run that cycle across both files.
- `implement-spec` delegates the hands-on work, while this run kept the final check in the main session, as the request asked.

## What the build showed

- Neither subagent could load `tdd`: both reported the Skill tool as disabled. No test-first cycle ran.
- Steps that could not run here: issue tracker, integration branch, worktrees, merging and pull request (no repository). The optional exploration agent and `code-review` were skipped too.
- Matching treats every path as a possible folder, so a forgotten trailing slash cannot hide an overlap. `src/app` does not match `src/app2`.
- One owner gets one task per wave. Waves are picked in file order and are not the shortest possible schedule.

## What to type

Each line is its own message, in this order:

```text
/superpowers:dispatching-parallel-agents these <N> tasks: which can run at the same time?
/pstack:principle-separate-before-serializing-shared-state every file two lanes share: split it, or put them in order
/mattpocock-skills:implement-spec the brief, one lane per agent
```

`node projects/16-lane-planner/lanes.mjs <tasks.json>` must exit 0 before any agent starts. `implement-spec` expects the tracker from `/mattpocock-skills:setup-matt-pocock-skills`.

## Fits when

- ai_tools is judged: the task list and its waves show how the work was split between agents.
- prior_work is extend or open and the build is long enough for two or more lanes on one repository.

[All examples](../README.md)
