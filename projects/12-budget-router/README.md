<!-- Copied from a note. Change the note, then run: node core/events.mjs readmes -->

# 12 Budget Router

A router that asks the cheap model first, climbs one level when the task is hard or a validator rejects the answer, and refuses any call that could pass the budget. One skill supplies the facts, one the pattern, one the size limit, and they disagree in useful ways.

**Pattern:** [Detective](../README.md#eight-ways-skills-combine). **Check:** `node --test "projects/12-budget-router/*.test.mjs"` (7 tests)

## What it prints

`demo.mjs` asks until five cents are gone. Its answers are made up, no model is called:

```console
$ node projects/12-budget-router/demo.mjs
"yes" from claude-sonnet-5-6, $0.0042 spent
budget: claude-sonnet-5-6 could cost $0.0143, $0.0138 left
```

The small model said "maybe", so the next one was asked. When the money left could not cover another call, the router refused it.

## The skills and their jobs

| Step | Skill | Repo | What it made the run do |
|---|---|---|---|
| 1 | claude-api | [anthropics/skills](https://github.com/anthropics/skills) | Rewrite `models.json` with ids, prices, dates and source files |
| 2 | cost-aware-llm-pipeline | [affaan-m/ECC](https://github.com/affaan-m/ECC) | Add retries on transient errors and frozen cost records |
| 3 | ponytail | [DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail) | Cut both again and shrink the budget bookkeeping |

## The handover

1. claude-api leaves `models.json`: three models, prices cached 2026-12-10. The Fable entry of the first version is gone. Haiku's cache-read price was not stated in `SKILL.md`, so one line of `shared/model-migration.md` supplied it. No API code.
2. cost-aware-llm-pipeline kept the routing and the refusal, then added up to 3 attempts with backoff and `router.records()`. 9 tests passed at this step.
3. ponytail removed the retries, the records and the `sleep` option, and merged reserved and spent money into one counter. 7 tests pass.

Could not run or not used: a live price check (no network), a real model call (stub only), ECC's length thresholds (the brief names the escalation triggers), its forced model option and its prompt caching (the router builds no API request).

## Where they pull against each other

- claude-api says to default to Opus and never downgrade for cost unless the user decides. ECC says start cheap. The brief asked for cheap first, which is that decision.
- ECC asks for retry logic. claude-api says the SDKs already retry twice by default, so a second layer would stack. ponytail removed it.
- ECC asks for immutable cost tracking. The brief only needs a total and what is left, so ponytail removed the records.
- ECC's code names Sonnet 5 and a dated Haiku 4.5 id, and its price table lacks Haiku 5.5, Sonnet 5.6, Opus 5.6 and Fable 5.2. Its "3-4x cheaper" is 2x by its own table. claude-api won.
- claude-api suggests measuring one strong model at lower effort before building a cascade. Not measured here. Do that before you keep this router.

## What the build showed

- Changed from the first version: a failed call now stays charged at the worst case (it was free), and a `NaN` estimate or budget now refuses.
- Each call is charged its worst case before it starts, so three parallel asks on a 0.001 USD budget make one call.
- Haiku 5.5 has two price tiers split at 100K prompt tokens, and `input_tokens` counts only the uncached part. Adding only input and output would undercount.
- A reply with no token counts stays billed at the worst case.
- Price of the change: even an authentication error uses up budget.
- Limits: the worst case sees only the prompt string, so a system prompt or tool list added inside `call` is not covered, and `call` must honor `maxTokens`. A fallback to another model would be priced as the model asked for.

## What to type

Each line is its own message, in this order:

```text
/claude-api:claude-api model ids and prices for a router with <two or three> levels
/ecc:cost-aware-llm-pipeline route <the task> cheap first, with a budget
/ponytail:ponytail the smallest router that still refuses to overspend
```

It is a module: import `createRouter` from `projects/12-budget-router/router.mjs`.

## Fits when

- `ai_tools` is allowed or judged, and the app calls Claude at run time on limited credits.
- The medium is agentic-web or devtool, where an unattended loop can keep spending.
- A judging criterion rewards cost control or feasibility, and a refused call can be shown in the demo.

[All examples](../README.md)
