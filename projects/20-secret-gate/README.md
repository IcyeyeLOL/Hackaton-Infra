<!-- Copied from a note. Change the note, then run: node core/events.mjs readmes -->

# 20 Secret Gate

A scanner for keys, hardcoded passwords and a publishable `.env`, in the files and in old commits, with file, line and a masked value. A checklist says what to look for and two safety skills watch commands, but only the scanner stops on what is in the files.

**Pattern:** [Gate](../README.md#eight-ways-skills-combine). **Check:** `node --test "projects/20-secret-gate/*.test.mjs"` (10 tests)

## What it prints

In a folder with a key in the code (a made-up one), and then without it:

```text
$ node projects/20-secret-gate/scan.mjs my-entry
index.mjs:2 anthropic sk-a...(49 chars)
STOP: 1 findings in 3 files
$ node projects/20-secret-gate/scan.mjs projects
CLEAN: 0 findings in 83 files and 1 commits
```

## The skills and their jobs

| Step | Skill | Repo | Job in this combo |
|---|---|---|---|
| 1 | security-review | [affaan-m/ECC](https://github.com/affaan-m/ECC) | Its secrets section decides what must never be published |
| 2 | git-guardrails-claude-code | [mattpocock/skills](https://github.com/mattpocock/skills) | Its hook script shows which git commands would be blocked |
| 3 | careful | [garrytan/gstack](https://github.com/garrytan/gstack) | Asks before destructive commands such as `rm -r` or a force-push |

## The handover

1. security-review bans hardcoded keys, tokens and passwords. The first version had no rule for a quoted password or token, or a password inside a URL. Both were added, with tests. Values read from the environment pass.
2. `node scan.mjs <folder>` exits 0 (clean), 1 (finding) or 2 (could not scan). In a repository it reads the files git would publish, and every line that was ever committed.
3. git-guardrails changed no code. Its patterns were run through plain `grep` against sample commands.
4. careful was tried with `rm -rf` on a throwaway folder in the project. It stopped the command with `[careful] Destructive: recursive delete (rm -r)`. A plain `rm` and `rmdir` then removed the folder.

## Where they pull against each other

- guardrails blocks every push, whatever is in it. careful does not list an ordinary push. The scanner stops only on a finding, and only when someone runs it.
- With the guardrails hook working, the agent cannot do "scan, then push". The push is yours.
- careful's hook was active in this run. The guardrails hook was not installed, on request.

## What the build showed

- The guardrails hook needs `jq`. Tested both ways: without `jq` it exits 0 and lets the push through, with `jq` it exits 2 and blocks.
- `git -C <dir> push` is never matched.
- Its patterns also miss `git -c a=b push`, a double space, `clean -df`, `clean --force`, `branch --delete --force`, `checkout -- .`, `restore <path>` and `gh repo create --push`. They do match `echo "git push"`.
- 10 tests pass, with fake keys assembled at run time.
- **The first version was not good enough.** A test of the whole setup later that day gave it made-up keys in 20 formats real services use, and it called every one clean. Now it finds all 20, among them Google, Slack, Stripe, ElevenLabs, Hugging Face, npm, Groq, SendGrid, Telegram, login tokens, and passwords without quotes in settings files.
- The new URL rule first flagged a comment in `scan.mjs` itself, which was reworded.
- A scan of `projects` and `core` first flagged 3 lines in the `10-twilio-twin` tests. They are fake on purpose and now carry a `secret-gate: allow` comment with the reason. The scan after that was clean.
- Not run: the live guardrails verify (needed approval) and its install steps.
- A key that was committed and edited out later is found too, with the commit. Taking it out of the file does not help then: make a new one at the service.
- A 9 second animation shows what the gate does. It is `projects/animations/key-scan/out/key-scan.gif`.
- Stand-ins such as `your-key-here` are skipped. Other test values can still stop it: write `secret-gate: allow <reason>` on that line. Other people's code holds many of those, ours none.
- What still passes: a key in a format nobody wrote a rule for, and a password without quotes in a plain text or Markdown file. Nothing runs the gate by itself yet.

## What to type

Each line is its own message, in this order:

```text
/ecc:security-review secrets only: what must never reach the public repository?
/git-guardrails-claude-code show me what it would block
/gstack-careful on
```

`node projects/20-secret-gate/scan.mjs <folder>` must exit 0, for an entry with the entry's own folder. Run `git push` yourself after that. PowerShell 5.1 has no `&&`.

## Fits when

- Submission item: a public code repository.
- Medium: any, above all voice or other work that uses service auth tokens.
- ai_tools allowed or encouraged: an agent writes code that may hardcode a key.

[All examples](../README.md)
