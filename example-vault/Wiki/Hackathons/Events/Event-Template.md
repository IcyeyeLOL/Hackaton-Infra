---
title: "Event: <event name>"
type: project
priority: high
read_when: "working on anything for <event name>"
tags: [hackathon, event]
updated: <today>
event: "<event name>"
also_called: []
status: watching
signup: unknown
rules: unknown
opens: unknown
closes: unknown
where: unknown
checkpoints: []
prior_work: unknown
ai_tools: unknown
disclose: []
team_max: unknown
medium: [unknown]
needs: []
criteria: [unknown]
submit: [unknown]
prizes: unknown
evidence: not-found
checked: <today>
unverified:
  - "May the same project also be entered in another hackathon?"
ask_organisers: []
asked:
---

# Event: <event name>

<!-- guide -->
> This is the template. Make a new note with `node core/events.mjs new "<name>"` in the code folder. It copies this file without this guide.

| Field | What goes in it |
|---|---|
| event, also_called | The exact name, and the short names people use. `check` uses both to find event facts that leaked into the core notes |
| status | watching, entering, submitted, done or skipped |
| signup | Is the sign-up done? open (not signed up yet), applied (waiting to hear), done, refused, not-needed or unknown. No page can tell, so ask the person who enters |
| rules | Link to the rules page, not the landing page. Only announced so far? Leave `unknown` and put the link to the announcement under `unverified`, then `ask` puts it among the questions |
| opens, closes | `2029-05-01 17:00 America/New_York`. Always the zone name, never EST or an offset, so summer time stays right. Only the date if no hour is published |
| where | `online`, or the place and whether somebody has to be there to win |
| checkpoints | One per line: `2029-04-07 09:00 Europe/Berlin \| idea form`. Also the last day to book travel or order parts. And after the close: the day until which a site or a number has to keep working. `check` reports a date that stands in `submit` or `needs` and is missing here |
| prior_work | What made before the start may go in: none, generic (starters and helpers), extend (your own product, only the new part counts), open (anything), not-mentioned, unknown |
| ai_tools | allowed, encouraged, judged, banned, not-mentioned or unknown |
| disclose | Everything the submission has to say openly |
| team_max | A number, none stated, or unknown |
| medium | voice, web, agentic-web, xr, devtool, any, or a new word. Combos are matched on this word |
| needs | Pass or fail conditions that come before scoring |
| criteria | Each criterion with its weight, if published |
| submit | Each thing to hand in, with its limits |
| evidence | read (one of us opened the rules page), second-hand (somebody's report) or not-found |
| checked | The day the note was last compared with its source. `check` reminds you after 30 days, later while the event is still far away |
| unverified | One short question per line for what no other field covers, or where sources disagree. A field that says `unknown` is asked by itself. `ask` turns both into a prompt. Until it is settled it counts as not allowed |
| ask_organisers | What the rules leave out, once somebody has read them. A field that says `not-mentioned` is asked by itself. `organisers` turns both into a message. A person sends it |
| asked | The day that message was sent. The board counts the days since |

<!-- /guide -->
What has to be built, for whom, in one or two sentences.

## Where the facts come from

Who read which page on which day. Quote the sentence for anything that could disqualify the entry.

## What it rewards

What the criteria ask for in plain words, and the one thing the first ten seconds of the demo must show.

## Our entry

The idea, the one real user, the loop we show, who does what. Empty until chosen.

## Prepared before the start

Each piece made before the start, its kind (process, generic or product), and where the submission says so.

## After it ends

When and where it was handed in, and what has to keep working until when. Later the result, what worked, what to change. A lesson that holds for any event goes to [[Wiki/Hackathons/Hackathon-What-Wins|What wins]], without this event's name.

## Related
[[Wiki/Hackathons/Hackathon-START-HERE|Hackathon START HERE]]
