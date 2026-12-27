<!-- Copied from a note. Change the note, then run: node core/events.mjs readmes -->

# 22 Deadline Board

`node board.mjs` in the project folder prints invented sample deadlines, soonest first, in local time with days left. Built naive on purpose, then debugged: one skill demands a cause before a fix, one demands a red command first, one demands the fix covers every instance.

**Pattern:** [Detective](../README.md#eight-ways-skills-combine). **Check:** `node --test "projects/22-deadline-board/*.test.mjs"` (8 tests)

## What it prints

Seen on a computer in New York, with a fixed "now":

```console
$ node projects/22-deadline-board/board.mjs --now 2027-01-10T12:00:00Z
  9 days  Tue, Jan 19, 17:00 EST  Paper Lantern Jam: submit (invented sample)
 27 days  Sat, Feb 6, 10:00 EST  Tin Robot Weekend: kickoff (invented sample)
 29 days  2027-02-08 (time not confirmed)  Tin Robot Weekend: video link (invented sample)
 80 days  Wed, Mar 31, 17:00 EDT  Harbor Light Sprint: submit (invented sample)
 89 days  2027-04-09 (time not confirmed)  Harbor Light Sprint: results (invented sample)
```

## The skills and their jobs

| Step | Skill | Repo | What it made the run do |
|---|---|---|---|
| 1 | systematic-debugging | [obra/superpowers](https://github.com/obra/superpowers) | Reproduce, trace the bad value to its source, write failing tests, make one fix |
| 2 | diagnosing-bugs | [mattpocock/skills](https://github.com/mattpocock/skills) | Go red on the exact symptom, minimise it, rank hypotheses, keep the test |
| 3 | principle-fix-root-causes | [jiroamato/pstack](https://github.com/jiroamato/pstack) | Ask if each odd state is legitimate and find the same fault elsewhere |

## The handover

1. systematic-debugging ran the naive board in New York time: January read 17:00, "31 March 17:00" read 18:00 EDT. The cause was a fixed offset table. Against it 3 tests failed and 3 passed; with Intl and IANA zones all 6 passed.
2. diagnosing-bugs got a fixed bug, so the fixed -05:00 was put back temporarily. One test on the board line went red with 18:00 EDT, then green. It replaced the test that only checked the UTC value.
3. The root cause principle added tests for the hours around a clock change: 2 failed, 6 passed. After the second fix, 8 of 8.

Against the first version:

- A repeated hour now always means the earlier one. Before, Europe/Berlin got the later one.
- Sorting no longer converts midnight in the viewer's zone. Before, an untimed entry on 14 March crashed the board for America/Havana.
- Sample data and tests are invented.

## Where they pull against each other

- diagnosing-bugs wants 3 to 5 ranked hypotheses, systematic-debugging wants a single one. This run stated one in step 1 and ranked three in step 2.
- Running diagnosing-bugs second meant its red-first rule met code that was already fixed. Putting the bug back was needed to see it fail.

## What the build showed

- A January date hides the bug. The test has to sit after the March clock change.
- The first fix at the cause was still incomplete: its offset guess chose a repeated hour differently east and west of UTC.
- A clock time that does not exist (02:30 on 14 March in New York) is refused, so the data gets corrected.
- Entries with no time print "time not confirmed" and get no hour. An untimed date can end earlier in the organiser's zone than yours, so confirm those on the event page.
- Not checked: impossible dates such as 30 February, and a timed entry with no zone, which would silently use the viewer's.
- Could not run: the git history check and commit message (no repository), the two companion skills named by systematic-debugging (no tool to load them), glossary and ADR reading (none seen), and user review of the hypotheses (nobody to answer).

## What to type

Each line is its own message, in this order:

```text
/superpowers:systematic-debugging the board shows <the deadline> one hour late
/mattpocock-skills:diagnosing-bugs same bug: give me one red test first
/pstack:principle-fix-root-causes is this the cause or a patch?
```

`node projects/22-deadline-board/board.mjs`. For real events use `node core/events.mjs`, which carries the same date fix.

## Fits when

- A submission item or cutoff is stated in the organiser's time zone and the team works in another.
- The medium is any, and the build window crosses a daylight saving change.

[All examples](../README.md)
