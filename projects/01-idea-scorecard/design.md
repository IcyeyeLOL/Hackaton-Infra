# Design: tools for small volunteer groups

Mode: Builder. Status: DRAFT (not approved by a person, not independently reviewed).

## Problem Statement
Small volunteer groups lose what one person knows when the shift or the organiser changes. Build something in 24 hours that can be shown in under 2 minutes.

## What Makes This Cool
You mumble into a phone in a parked van, and the next volunteer gets a clean card: what broke, who is waiting, where the key is.

## Constraints
24 hours. Invented theme, so no real users, data or judging rules.

## Premises
1. The pain is the handover, not the scheduling.
2. Volunteers will not fill in forms, so input must be something they already produce (voice, chat).
3. A demo with invented notes is enough to show the idea.

## Approaches Considered
- A, minimal: Shift baton on pasted transcript text. Small effort, low risk. Chosen.
- B, ideal: Shift baton with recording, transcription and a history per route. Rejected: too much for 24 hours.
- C, lateral: Sound hunt as onboarding. Rejected for now: nobody has said the problem is real.

## Recommended Approach
A. It keeps the surprise (rambling in, card out) and skips audio capture.

## Open Questions
- Is learning the site a real problem for new cleanup volunteers? Left unanswered in ideas.json.

## Council: which of the tied two to build
No subagents were available, so one assistant wrote all four voices. Treat the agreement as one opinion, not four.

- **Architect:** Shift baton. One short input, one card, easy to check.
- **Skeptic:** Neither problem is proven. A three-line handover template might be enough; try that first.
- **Pragmatist:** Shift baton. Messy note in, clean card out shows well in 2 minutes.
- **Critic:** Shift baton can drop or invent an urgent detail, so show the original text beside the card. A group chat carries more private data.

### Verdict
- **Consensus:** text in, one page out is buildable either way.
- **Strongest dissent:** the Skeptic's template may make both unnecessary.
- **Premise check:** yes, "real problem" is judgement only.
- **Recommendation:** build Shift baton, with the original text shown beside the card.

## Grilling record
The builder and the answers are the same assistant working from the brief. No person confirmed them.

Round 1
- Q1 Does Shift baton start from typed text, not audio? Yes: approach A.
- Q2 With no users, may "real problem" be a builder's judgement if a concrete failure can be named? Yes, as judgement, not evidence.
- Q3 Can anyone name what goes wrong today without Sound hunt? No: a newcomer can walk the site with someone. Its score stays open.

Round 2
- Q4 Are the top two equally hard to run? Yes: both are text in, one page out. Both get 4.
- Q5 Is either problem better supported? No: both rest on premise 1. Both get 4.
- Q6 Does Street lending shed stay removed? Yes: accounts, bookings and deposits do not fit in half the time.

Round 3
- Q7 Leave the 16 to 16 tie for the council instead of forcing a winner? Yes.

## Success Criteria
SUCCESS: by hour 24, three invented transcripts each produce a correct card in one demo under 2 minutes.

## Distribution Plan
A local script. No deployment.

## Next Steps
1. Write three invented transcripts and the cards they should produce.
2. Turn a transcript into a card.
3. Rehearse the 2 minute demo.
