<!-- Copied from a note. Change the note, then run: node core/events.mjs readmes -->

# 15 Handoff Pack

A script that builds a handoff file (at most 60 lines) from git, `shortcut:` comments and a small `state.json`, writes it next to the folder and prints whether now is a good moment to compact.

**Pattern:** [Ledger](../README.md#eight-ways-skills-combine). **Check:** `node --test "projects/15-handoff-pack/*.test.mjs"` (5 tests)

## What it prints

`node projects/15-handoff-pack/pack.mjs <folder> --focus "record the demo"` writes a file like this one, shortened here:

```text
# Handoff, 2026-12-27T21:58Z
Next session: record the demo
Goal: a beekeeper speaks, the hive log is written
## Done
- the log entry is read back
## Blocked
- no phone number yet
## Last commits
- e34026f Read the entry back before saving
## Shortcuts in code
- log.mjs:2 one time zone only, ask the caller when a second one shows up
```

## The skills and their jobs

| Step | Skill | Repo | What it made the run do |
|---|---|---|---|
| 1 | handoff | [mattpocock/skills](https://github.com/mattpocock/skills) | Date it, warn it may be stale, redact, point at artifacts, suggest skills, save to temp |
| 2 | context-save | [garrytan/gstack](https://github.com/garrytan/gstack) | Draft a lean checkpoint and save it with the skill's own helper |
| 3 | strategic-compact | [affaan-m/ECC](https://github.com/affaan-m/ECC) | Judge the boundary: compact after a milestone, not mid-step, with state written down |

## The handover

1. handoff: `pack.mjs` writes `HANDOFF-<folder>.md` next to the folder (first inside it, then in the temp folder as the skill wants), takes `--focus`, and also redacts passwords, emails and phone numbers.
2. A handoff was also written by hand for adding a second webhook to the Twilio twin. The write to the temp root was denied, so it went to the session scratchpad.
3. context-save: the helper ran and wrote a checkpoint under `~/.gstack/projects/`. No project code changed.
4. strategic-compact: `pack.mjs` now prints one line: no (changed files), yes with a `/compact Focus on ...` command, or not yet (no next step).

## Where they pull against each other

- handoff saves to the temp folder, so the file is not committed by accident. But a temp folder can be cleared, and then the only record is gone. So the script writes next to the folder: outside the repository, and it stays. `--out <file>` puts it somewhere else.
- context-save wants about 20 to 30 lines and no git log dumps. The script keeps the last 5 commits because the brief asks for them, capped at 60 lines.
- strategic-compact decides by phase and context size. The script sees only changed files and the recorded next step, so outside git it cannot detect unfinished work.

## What the build showed

- The checkpoint held what the script's 16-line file for the twin did not: active decisions, dropped approaches with reasons, concrete next steps and key files.
- That folder has no `state.json` and is not a git repository, so Done, Next and Blocked read "none". The file was still usable as a pointer.
- Test files are not scanned for `shortcut:` comments, so fixtures stay out. A real shortcut in a test file is missed.
- Redaction is pattern matching: it misses names and unknown key formats. It is not the secret scan from [Combo 20](../20-secret-gate).
- Last run: 5 of 5 tests passed in about 2.1 s.
- Not run: `/compact`, the compaction hook and context restore.

## What to type

Each line is its own message, in this order:

```text
/mattpocock-skills:handoff <what the next session will work on>
/gstack-context-save before I close the session
/ecc:strategic-compact is now a good moment to compact?
```

`node projects/15-handoff-pack/pack.mjs . --focus "<next job>"` writes the handoff from files and git. For the entry `entries/my-entry` that is `entries/HANDOFF-my-entry.md`. The skills add what only the chat knows.

## Fits when

- ai_tools is allowed, encouraged or judged, and the build runs longer than one agent session.
- prior_work is extend or open, so the next session needs to know what is done and what is still open.
- medium is any: the script reads only files and git.

[All examples](../README.md)
