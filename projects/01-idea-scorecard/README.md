<!-- Copied from a note. Change the note, then run: node core/events.mjs readmes -->

# 01 Idea scorecard

A script ranks ideas against the event's criteria, removes any that fail a knockout, and names every unanswered question. One brainstorm skill alone gives you exciting ideas and no way to drop the ones you cannot ship.

**Pattern:** [Relay](../README.md#eight-ways-skills-combine). **Check:** `node --test "projects/01-idea-scorecard/*.test.mjs"` (7 tests)

## What it prints

```console
$ node projects/01-idea-scorecard/score.mjs
rank  total  idea
1     16     Shift baton: a driver's rambling voice note becomes the next volunteer's briefing card
2     16     If I vanish: a club's group chat becomes a one-page survival sheet for the next organiser
removed: Street lending shed: a whole neighbourhood's tools with accounts, bookings and deposits (failed core_in_half_the_time)
unanswered: real_problem (Sound hunt: new park cleanup volunteers learn the site by finding recorded noises)
too close, run council

This is the built-in example. For your own ideas: node score.mjs ideas.json [criteria.json]
```

The first two are tied, so it says so instead of picking one.

## The skills and their jobs

| Step | Skill | Repo | Job in this combo |
|---|---|---|---|
| 1 | office-hours (builder mode) | [garrytan/gstack](https://github.com/garrytan/gstack) | Brainstorm four ideas, state premises, compare three approaches, write a design doc |
| 2 | grilling | [mattpocock/skills](https://github.com/mattpocock/skills) | Question every score in numbered rounds, each with a recommended answer |
| 3 | council | [affaan-m/ECC](https://github.com/affaan-m/ECC) | Take a position, hear Skeptic, Pragmatist and Critic, give a verdict |

## The handover

1. office-hours left four new ideas in `ideas.json` with guessed scores, one left empty, and a draft `design.md`. It writes no code.
2. grilling ran three rounds, seven questions. It lowered two scores by one point each because nothing justified the gaps, and left one `real_problem` score open.
3. `node projects/01-idea-scorecard/score.mjs` then showed a 16 to 16 tie and printed `too close, run council`.
4. council chose the handover-briefing idea, with the original text shown beside the generated card. The verdict is in `design.md`.

Against the first version: new sample ideas, a design doc with the grilling and council records, the tie at 16 instead of 17, and 6 tests instead of 4 (added: the exact 5 percent boundary and the command itself). The scoring logic is unchanged. A project rule, not a skill, removed an event name from `criteria.json` and renamed one criterion to `in_time`.

## Where they pull against each other

- office-hours asks one question at a time and leads with delight. grilling asks the whole open round at once and wants decisions. Use office-hours first, then grilling.
- office-hours forbids code and ends in a design doc. The script has to be finished outside it.
- Delight is not one of the four criteria, so the criteria decide the ranking.
- grilling waits for the user to confirm, and council needs three fresh subagents. With nobody to answer and no subagents, one assistant played every part.

## What the build showed

- None of the five builder questions in office-hours asks whether an idea fits the event rules. The `fits_rules` knockout has to come from you.
- With four equal criteria scored 1 to 5, "within 5 percent" means a tie or 20 against 19.
- Grilling exposed that `real_problem` is judgement, not evidence, for every scored idea.
- The council's four voices came from one assistant, so their agreement counts as one opinion. The strongest dissent: a three-line handover template may be enough.
- Not run in office-hours: setup prompts, brain lookups, logs, the home-folder doc copy, git steps, web search, second opinion, spec review, inline printing of the doc. Its approval gate was self-answered.
- Scores and ideas are invented. The equal weights are an assumption to replace.
- A test of the whole setup later that day found that the command read its own example whatever you gave it. Now it reads your files, and it refuses to score your ideas by the example's criteria.

## What to type

Each line is its own message, in this order:

```text
/gstack-office-hours builder mode: brainstorm <theme> for a <N> hour hackathon and leave me with four ideas
/mattpocock-skills:grilling grill me on these four ideas until every score has an answer
/ecc:council the top two ideas are close, which one do I build?
```

`node projects/01-idea-scorecard/score.mjs ideas.json` ranks your ideas and says "too close" when it is. Use the third line only then.

It wants a `criteria.json` next to the ideas. Write it from the fields `criteria` and `needs` in the event note, with the event's own weights. The example in the folder shows the shape, not the content. A knockout that fits every list: would a plain chat box do the same?

## Fits when

- prior_work is none: the ideas are still open and nothing is built yet.
- The judging criteria are published and can be scored 1 to 5 per idea.
- ai_tools is allowed or encouraged, and there is a person to answer the grilling questions.

[All examples](../README.md)
