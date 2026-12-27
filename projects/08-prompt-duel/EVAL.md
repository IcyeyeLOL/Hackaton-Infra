## Do not quote these numbers

Checked with `gstack-eval-plan prereg --check`: incomplete, 0 of 9 sections. This was an exploratory run.

- Prompt B and the hard cases have the same author, who wrote them together. B's rules match those cases.
- The pass mark was set after the scores were known.
- One run per prompt, all 12 sentences in one call, so the cases are not independent trials.
- Only 1 case differs. The sign test needs at least 6.
- Each subagent used about 10,500 tokens for a short prompt, so other instructions were probably loaded. There is no clean no-stack arm.
- The model was haiku only.

To publish: new sentences from someone who has not seen prompt B, a preregistration before any run, repeated isolated runs.

## EVAL DEFINITION: prompt-duel

The pass mark was written after the first run of both prompts, so that run is a baseline, not a blind test.

### Capability eval (prompts A and B)
Cases: the 12 sentences in `cases.json`, expected labels written before any run.
Grader: code, `node duel.mjs`. Exact label after ignoring case, punctuation and extra spaces.

Pass mark, per prompt:
- [ ] at least 90% correct (11 of 12)
- [ ] no false cancel (a non-cancel sentence labelled cancel)

Winner: two-sided sign test. No winner if p > 0.10 or fewer than 6 cases differ.

### Regression eval (grader)
`node --test "projects/08-prompt-duel/*.test.mjs"` passes every time.

### Reliability
One recorded run per prompt, so only pass@1 is known. pass@3 and pass^3 need three fresh runs each.

## EVAL REPORT: baseline (haiku, 1 run each)

| Prompt | Correct | False cancels | pass@1 |
|--------|---------|---------------|--------|
| A | 11/12 (missed 8) | 0 | PASS |
| B | 12/12 | 0 | PASS |

Verdict: too close to call (1 case differs, p = 1.0000).
