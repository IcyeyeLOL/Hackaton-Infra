<p align="center">
  <img src="projects/animations/new-card/out/new-card.gif" width="720" alt="A loom reads one punched card after another and weaves the picture on each card into the cloth. The words say: New hackathon. Same setup. Each event's rules go in like a new card. The tools stay the same.">
</p>

<h1 align="center">Hackathon Infra</h1>

<p align="center">
  Olakunle Ajani's setup for every hackathon.<br>
  A new event is a new note, never new code.
</p>

<p align="center">
  <a href="https://github.com/IcyeyeLOL/Hackaton-Infra/actions/workflows/tests.yml"><img src="https://github.com/IcyeyeLOL/Hackaton-Infra/actions/workflows/tests.yml/badge.svg" alt="Tests"></a>
  <img src="https://img.shields.io/badge/Node-22%20or%20newer-26358A" alt="Node 22 or newer">
  <img src="https://img.shields.io/badge/packages%20to%20install-0-D9432C" alt="Packages to install: 0">
</p>

<p align="center">
  <a href="#try-it-in-a-minute">Try it</a> |
  <a href="#how-it-works">How it works</a> |
  <a href="#examples">Examples</a> |
  <a href="#the-skill-kit">Skill kit</a> |
  <a href="#use-it-for-your-own-hackathons">Make it yours</a>
</p>

Every hackathon has other dates, other rules and another list of things to hand in. Here each one is a note with the same fields. The tools read the note and tell you what is due next, what you may prepare, what you have to disclose and what to hand in.

Around that sit small examples of AI skills working together, and the checks that run before anything goes out.

## Try it in a minute

You need [Node](https://nodejs.org) 22 or newer and nothing else.

```bash
git clone https://github.com/IcyeyeLOL/Hackaton-Infra
cd Hackaton-Infra
node core/events.mjs
```

Two invented hackathons come with it, so there is something to see right away:

```console
$ node core/events.mjs
3 days         Paper Lantern Jam [entering]
               opens: Dec 30, 2026, 6:00 PM
               earlier code: generic | AI tools: encouraged | not confirmed: 1
40 days        Tin Robot Weekend [watching]
               opens: Feb 5, 2027, 3:00 AM
               earlier code: unknown | AI tools: not-mentioned | not confirmed: 6
               sign-up: not done yet

These events are invented. To see your own: example-vault/README.md
...
```

Ask for one event and you get everything about it. A word of its name is enough:

<details>
<summary><code>node core/events.mjs plan lantern</code></summary>

```console
$ node core/events.mjs plan lantern
Paper Lantern Jam [entering], not started, online, facts checked 2026-12-27 (read)
Dates (your local time)
  - 3 days: opens, Dec 30, 2026, 6:00 PM
  - 4 days: idea form, Dec 31, 2026, 12:00 PM
  - 5 days: closes, Jan 1, 2027, 5:00 PM
Season note, Order
  - Days: 2026-12-28 to 2026-12-29; Work: Starter and demo script for Paper Lantern Jam
  - Days: 2026-12-30 to 2027-01-01; Work: Paper Lantern Jam; Only if: the idea is chosen the day before
Season note, Decisions to make
  - Paper Lantern Jam: which of the three ideas?
What you may do now
  - process: yes, always (checklists, prompts, skills, practice runs)
  - generic: yes (starter, deploy script, helpers), keep it empty of this entry's features
  - product: only after the start
AI tools
  - encouraged, list what you used
Say so in the submission
  - starter code, with a link
  - the AI tools you used
Pass or fail first
  - opens on a phone without an account
How it is scored
  - Somebody needs it 40
  - It works live 40
  - Story 20
Hand in
  - [ ] public repository
  - [ ] video, 2 minutes at most
The rules do not say, ask the organisers or let a person decide
  - May somebody join the team after the start?
Combos made for web
  - 04 Hero Page
  - 07 Agent Ready Judge
  - 17 Palette Arena
  - 18 Hedged Request
  - 21 Speed Gate
  - 26 Motion Check
  - 27 Point and Fix

16 more combos fit any event, see projects/README.md.
```

</details>

## How it works

```mermaid
flowchart TD
  rules["Rules page of a hackathon"] --> note["<b>One note per event</b><br>always the same fields"]
  note --> tool["<b>core/events.mjs</b><br>what is due,<br>what is allowed,<br>what to hand in"]
  tool --> build["<b>You and your agent</b><br>build the entry"]
  kit["<b>Skill kit</b><br>skills from many repos,<br>small examples"] --> build
  build --> gate["<b>Gates</b><br>tests, secret scan"]
  gate --> out["Hand in"]
  out -. "what you learned" .-> note
```

- **One note per event.** Dates, what may be prepared, whether AI tools are allowed, what to hand in. The [template](example-vault/Wiki/Hackathons/Events/Event-Template.md) explains every field.
- **The tools know no event by name.** They only read the fields, so the same setup fits an event that does not exist yet.
- **Unknown means no.** What nobody has read in the rules yet counts as not allowed, and goes on a list of questions.

| Command | What you get |
|---|---|
| `node core/events.mjs` | every live event, next date first |
| `node core/events.mjs plan <words>` | one event: dates, rules, what to disclose, what to hand in |
| `node core/events.mjs new "<name>"` | a note for a new event |
| `node core/events.mjs ask` | the open questions, as a prompt for a researcher who can open web pages |
| `node core/events.mjs organisers` | what the rules leave out, as a message to the organisers. It sends nothing |
| `node core/events.mjs check` | wrong dates, empty fields, old facts, broken links |

## What is where

| Folder | What is in it |
|---|---|
| [`core/`](core) | The tools: dates and rules of your events, and a check of the skill kit |
| [`example-vault/`](example-vault) | Two invented hackathons as notes, and how to use your own notes |
| [`projects/`](projects) | Small examples, each with a guide and tests |
| [`projects/animations/`](projects/animations) | The two animations on this page, drawn by code |
| [`.claude/`](.claude) | For Claude Code: the list of plugins, two skills of our own and one agent type |
| [`AGENTS.md`](AGENTS.md) | What an AI agent reads first when it works here |

## Examples

A skill is a set of instructions that an AI agent loads for one kind of task. One skill alone overdoes its own idea. Each example puts skills from different repos to work on one small thing, and its guide says what each skill did, where they disagreed and who won.

<p align="center">
  <a href="projects/04-hero-page"><img src="projects/04-hero-page/preview.png" width="49%" alt="A blue page for a voice log for beekeepers: Say It with Your Gloves On"></a>
  <a href="projects/06-pitch-deck"><img src="projects/06-pitch-deck/preview.png" width="49%" alt="The first slide of a pitch deck: Combtalk, hive notes you can say with your gloves on"></a>
  <a href="projects/07-agent-ready-judge"><img src="projects/07-agent-ready-judge/preview.png" width="49%" alt="A sign-up page for a skill swap evening with a mug, a book and pencils"></a>
  <a href="projects/17-palette-arena"><img src="projects/17-palette-arena/preview.png" width="49%" alt="The same small screen in three colour palettes: 3 of 5 palettes pass contrast"></a>
  <a href="projects/26-motion-check"><img src="projects/26-motion-check/preview.png" width="49%" alt="A page to reserve a cordless drill for one day, Wednesday is chosen"></a>
  <a href="projects/27-point-and-fix"><img src="projects/27-point-and-fix/preview.png" width="49%" alt="A page with three tools to borrow. Somebody clicked on a button and typed: Can the cards bounce in every time I switch this?"></a>
</p>

Eight ways to combine skills, with one example to start from:

| Way | The idea | Try this one |
|---|---|---|
| Relay | One skill leaves a file, the next one reads it | [Ticket waves](projects/02-ticket-waves) finds out which tasks can start together |
| Engine and brake | One pushes for more, another cuts it back | [Mini MCP server](projects/05-mini-mcp-server) gives an agent two small, safe tools |
| Maker and judge | One makes it, another checks it against a list | [Agent-ready judge](projects/07-agent-ready-judge) takes a page from 0 of 8 to 8 of 8 |
| Twin | A fake of a service, so you can build without it | [Twilio twin](projects/10-twilio-twin) calls your phone app before you own a number |
| Detective | The cheap check first, the expensive one on doubt | [Voice intent](projects/23-voice-intent) reads what a caller wants |
| Ledger | A log runs beside the work | [AI process log](projects/13-ai-process-log) turns decisions into a page for the judges |
| Parallel lanes | Several versions at once, one winner | [Palette arena](projects/17-palette-arena) throws out the unreadable ones first |
| Gate | Nothing is done until a check says so | [Ship gate](projects/19-ship-gate) does not accept yesterday's proof |

**[See all examples](projects/README.md)**, with a table that says which ones fit your event.

## Nothing secret goes out

<p align="center">
  <img src="projects/animations/key-scan/out/key-scan.gif" width="320" alt="A suitcase in an airport scanner has a key inside. The gate stays shut until the key is lifted out. The words say: Finds the key before you push.">
</p>

[Example 20](projects/20-secret-gate) looks for keys, passwords and a forgotten `.env`, in every file and in every old commit. It stops with the file and the line, and never prints the whole key:

```bash
node projects/20-secret-gate/scan.mjs .
```

## Agents that talk to each other

Usually helper agents report back to one boss and know nothing of each other. The skill [`subagent-communication`](.claude/skills/subagent-communication/SKILL.md) starts a small team that writes to each other directly. Every file has one owner, one member decides, and the team is done when all of them name the same final version.

A second skill, [`animation-team`](.claude/skills/animation-team/SKILL.md), made the two animations on this page.

## The skill kit

The examples use skills from the repos below. They belong to their authors, so none of their files are in here. You install them yourself:

| Repo | Used here for |
|---|---|
| [poteto/plugins](https://github.com/poteto/plugins), as [jiroamato/pstack](https://github.com/jiroamato/pstack) | Principles, playbooks, plain words |
| [obra/superpowers](https://github.com/obra/superpowers) | Plans, tests first, step by step debugging |
| [mattpocock/skills](https://github.com/mattpocock/skills) | Specs, tickets, handoffs |
| [affaan-m/ECC](https://github.com/affaan-m/ECC) | Councils, evals, security, hundreds of special topics |
| [DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail) | The smallest version that works |
| [garrytan/gstack](https://github.com/garrytan/gstack) | Product questions, reviews, shipping |
| [anthropics/skills](https://github.com/anthropics/skills) | Design, slides, MCP servers |
| [23jmo/jmo-skills](https://github.com/23jmo/jmo-skills) | Interviews about a feature, polish and motion, a toolbar to point at faults |
| [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills) | Rules for web pages, speed |
| [multica-ai/andrej-karpathy-skills](https://github.com/multica-ai/andrej-karpathy-skills) | Four rules against overbuilding |

All are under the MIT licence except Anthropic's: there each skill has its own, most of them Apache 2.0. The toolbar skill `agentation` in jmo-skills has its own too, PolyForm Shield 1.0.0. The last two repos name theirs only in the README.

1. Open this folder in [Claude Code](https://claude.com/claude-code). It offers the plugins listed in `.claude/settings.json`. Look at them before you accept: a plugin runs with your rights.
2. Get the single skills: `npx -y skills@1.12.2 install -a claude-code --copy`
3. Get gstack, on Windows in Git Bash: `bash core/gstack.sh`. It takes about 1.2 GB. On a Mac or Linux follow gstack's own guide.
4. See what is missing: `node core/kit.mjs`

The tools in `core/` and all examples run without the kit.

## Use it for your own hackathons

1. Copy the example notes to a place of your own and tell the tools where it is. [example-vault](example-vault) shows how.
2. `node core/events.mjs new "Name of the hackathon"` makes the note. Fill it in from the rules page and write `unknown` for what you have not read yet.
3. [AGENTS.md](AGENTS.md) is written for Olakunle's agents. Put your own name and habits there.

**You do not program?** Give this to an AI helper that can run commands on your computer, for example Claude Code:

> Clone https://github.com/IcyeyeLOL/Hackaton-Infra, read README.md and example-vault/README.md, and set it up for the hackathon I want to enter. Ask me for its rules page. Explain every step in plain words.

## What it does not do yet

- Start an entry for you. The folder, the repository and the first deploy are still made by hand.
- Remind you. You have to run the board yourself.
- Check the list of things to hand in. It prints the list, you tick it off.
- Run the secret scan before a push. GitHub runs it after every push, and for a real key that is too late.

## Tests

```bash
node --test "core/*.test.mjs" "projects/**/*.test.mjs"
```

GitHub runs them on Linux and Windows after every push. They also run the commands shown in these guides and compare what comes out.

## Licence

Free to use, change and share, also for money, under the [MIT licence](LICENSE). Keep the licence text with every copy. The skills of other people are not in here and have their own licences, see [the skill kit](#the-skill-kit).
