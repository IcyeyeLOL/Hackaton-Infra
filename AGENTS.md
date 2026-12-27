# Hackathon code folder

You are helping Kunle with hackathons. This folder holds the tools, the skill kit and the examples. The knowledge is in Kunle's Obsidian vault.

## First

1. Run `node core/events.mjs`. It shows what is due next, and its last line is the path of the note to read first.
2. Read that note (`Hackathon-START-HERE.md`). It says what stands today and which other notes your task needs. Do not read them all.
3. Working on one event? `node core/events.mjs plan "part of its name"`.

The board says that the events are invented? Then this computer does not know the vault yet. Write its path into `core/config.local.json`, as `example-vault/README.md` shows.

## Rules

- Kunle speaks every prompt and never types one, so the text is a transcription and can be wrong. Names lose their slash and hyphen ("subagent communication skill" is `/subagent-communication`), and some words only sound right. Read for meaning and go on without correcting Kunle. A name you do not know is most likely one of ours, misheard: compare how it sounds with the whole list of events (`node core/events.mjs`, all of it), skills and notes before you think of anything else. Ask only if two readings lead to different work. Take exact names, numbers, dates and links from the note or the page, never from the sentence.
- Rules before code. A field that says `unknown` counts as not allowed. `not-mentioned` means the rules were read and say nothing: ask Kunle.
- A fact about one event goes into that event's note, never into this folder and never into the other notes.
- Work on an entry happens in `entries/<name>/`, a repository of its own. Nothing from `.claude/skills` goes into it.
- Kunle signed up, heard back or wrote to the organisers? Write it into the event note right away (`signup`, `asked`). No page can tell you.
- Ask Kunle before you send, post, call, push, deploy, register, submit or accept terms. Kunle types passwords and pays.
- Before every push: `node projects/20-secret-gate/scan.mjs entries/<name>` must exit 0, with `.` for this folder. Nothing runs it for you.
- This folder is the repository `IcyeyeLOL/Hackaton-Infra` on GitHub, and it is public. Everybody can read the files and the commit messages, so no real event names and nothing from the vault in either. Commit what you change here. `core/config.local.json`, `entries/` and other people's skills never go into it.
- The guides in `projects/` are copies of notes. Change the note, then run `node core/events.mjs readmes`. A block marked `console` has to show what the command really prints, a test compares them.
- Nothing is done without the command you ran and what it printed. Look at every page you change, on a phone width too.
- Never show a replay, a fake or a mock as live.
- Load three or four skills, not all. Use superpowers, pstack, gstack or ecc skills only when Kunle or a combo note names one. Never start `poteto-mode` on your own.
- Write to Kunle in short, plain sentences, with one recommendation. No em dashes.

## Commands

| Command | What it does |
|---|---|
| `node core/events.mjs` | what is due next |
| `node core/events.mjs plan <words>` | one event: its days in the season plan, what is allowed, what to disclose, what to hand in |
| `node core/events.mjs new "<name>"` | a note for a new hackathon |
| `node core/events.mjs ask [words]` | open questions as a prompt for Muse |
| `node core/events.mjs organisers [words]` | what the rules leave out, as a message Kunle can send |
| `node core/events.mjs check` | bad or empty fields, dates that make no sense, old facts, leaked event names, broken links, notes nobody links to, guides that are older than their note |
| `node core/events.mjs readmes` | copies the notes about the examples into the guides in `projects/` |
| `node core/kit.mjs` | installed skills, what is missing, and whether the combo commands still start one |
| `node --test "core/*.test.mjs" "projects/**/*.test.mjs"` | all tests, a few seconds |
