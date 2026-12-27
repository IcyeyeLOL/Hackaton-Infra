<!-- Copied from a note. Change the note, then run: node core/events.mjs readmes -->

# 02 Ticket waves

A script reads Markdown tickets with "Blocked by" lines, groups them into waves that can run at once, and prints the longest chain. The sample app is a phone line where a beekeeper speaks an inspection and gets a written log.

**Pattern:** [Relay](../README.md#eight-ways-skills-combine). **Check:** `node --test "projects/02-ticket-waves/*.test.mjs"` (9 tests)

## What it prints

```console
$ node projects/02-ticket-waves/waves.mjs
wave 1: 01 Speak a remark about a hive and get a dated log entry
wave 2: 02 Record the inspection findings | 06 Send the written log to the beekeeper's phone | 07 Read a hive's past entries
wave 3: 03 Read the entry back and confirm it
wave 4: 04 Correct a field, also by interrupting | 05 Inspect several hives in one call
longest chain: 01 > 02 > 03 > 04
```

Tickets in the same wave can be built at the same time.

## The skills and their jobs

| Step | Skill | Repo | What it made the run do |
|---|---|---|---|
| 1 | to-spec | [mattpocock/skills](https://github.com/mattpocock/skills) | Write `spec.md`: 20 user stories and one test seam, the conversation module |
| 2 | to-tickets | [mattpocock/skills](https://github.com/mattpocock/skills) | Cut 7 vertical slices with blockers, replacing the appointment tickets |
| 3 | writing-plans | [obra/superpowers](https://github.com/obra/superpowers) | Plan ticket 02 (findings) with interface, five review cases and 7 tests |
| 4 | principle-sequence-verifiable-units | [jiroamato/pstack](https://github.com/jiroamato/pstack) | Check each wave ends in something checkable, write failing tests first |

## The handover

1. to-spec hands over the seam and the rule that an unheard field stays "not reported".
2. to-tickets turns the stories into tickets. `waves.mjs` reads only the `# NN:` headings and the `Blocked by` lines.
3. The waves are 01, then 02, 06 and 07, then 03, then 04 and 05. The longest chain is 01, 02, 03, 04.
4. writing-plans takes ticket 02, because a wrong field looks as trustworthy as a right one. The first version planned barge-in.
5. The sequence principle left the order alone and added the phone-free entry point to ticket 01, which the plan's tests need.

## Where they pull against each other

- to-tickets says to avoid file paths and code because they go stale. writing-plans demands exact paths and test code. Tickets stay prose and only the plan carries code.
- to-spec wants one test seam. The plan for ticket 02 therefore tests through the conversation module, so ticket 01 has to fix that signature.
- to-tickets wants one file per ticket for a local tracker. This project keeps one `tickets.md`, a departure the script depends on.
- writing-plans wants its own plan file and commit steps. Here the plan is a section in `tickets.md` with no commit step.

## What the build showed

- 9 tests pass. The first version had 6.
- 7 tickets make 4 waves, at most 3 wide.
- Two tests failed first: a repeated ticket number was reported as a cycle with no names, and a file with no tickets was accepted.
- A ticket with no `Blocked by` line is rejected. Treating it as unblocked would start work too early.
- The plan's 7 tests have never run: the phone line itself is not built.
- Not run here: publishing to a tracker and its setup skill (no tracker), commits (no git), and a person confirming the seam, the breakdown or the plan.

## What to type

Each line is its own message, in this order:

```text
/mattpocock-skills:to-spec <what we just discussed>, keep it local
/mattpocock-skills:to-tickets the spec, as local Markdown tickets with blockers
/superpowers:writing-plans only for the riskiest ticket
/pstack:principle-sequence-verifiable-units check the ticket order: every wave must end in something I can run
```

`node projects/02-ticket-waves/waves.mjs <tickets file>` prints the waves and the longest chain.

## Fits when

- prior_work is none or generic: the spec, tickets and code are written once the event starts.
- ai_tools is allowed, encouraged or judged, and several agents or teammates build at once.
- A submission item or judging criterion asks to see the planning: the spec and ticket file show it.

[All examples](../README.md)
