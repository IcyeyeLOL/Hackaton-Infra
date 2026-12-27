# Optimization ledger for parse-fast.mjs

Metric: median wall time in ms, lower is better. Input: makeLog(200000, 42), 15 alternating rounds, node v26.13.0.
Hard constraint: same answer. Keep rule (chosen here, the brief sets none): FASTER against the current winner.
Band: the current side's own range. Budget: 3 rounds. Failures or timeouts: none.

| Run | Change (one per round) | Current median (band) | Candidate median | Verdict | Decision |
|---|---|---|---|---|---|
| baseline | slow against first fast | 59.0 (44.9 to 64.4) | 28.9 | FASTER 2.04x | start |
| 1 | matchAll over the whole log, no split | 26.1 (22.3 to 45.5) | 15.7 | FASTER | keep |
| 2 | exec loop instead of matchAll | 14.4 (14.2 to 14.9) | 13.8 | FASTER, small | repeat |
| 3 | repeat of run 2 | 14.0 (13.8 to 14.5) | 13.3 | FASTER, small | keep |
| final | slow against winner | 57.5 (44.4 to 68.0) | 15.8 | FASTER 3.63x | done |

Baseline and final: `node projects/21-speed-gate/speed.mjs`. Runs 1 to 3 called compare(log, current, candidate, 15)
from a temporary script, removed afterwards.

Limits: run 2 gained only about 4%, on one machine. No independent acceptance input, only the generated log
and a two-statuses-on-one-line test. Absolute times differ between processes, so compare within a run only.
Rollback: restore the split and per-line loop in parse-fast.mjs.
