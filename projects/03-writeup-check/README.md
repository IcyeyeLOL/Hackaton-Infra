<!-- Copied from a note. Change the note, then run: node core/events.mjs readmes -->

# 03 Writeup check

A script fails a write-up with a missing section, an unbacked or mismatched number, a claim with no evidence, or filler words. A writing skill alone improves the prose and leaves a wrong number in it.

**Pattern:** [Relay](../README.md#eight-ways-skills-combine). **Check:** `node --test "projects/03-writeup-check/*.test.mjs"` (7 tests)

## What it prints

```console
$ node projects/03-writeup-check/check.mjs
ok: 0 problems
This is the built-in example. For your own: node check.mjs WRITEUP.md [facts.json]
```

Write 150 instead of 105 into `WRITEUP.md`, rename a heading, and it stops:

```text
missing section: What is next
line 10: 150 is not in the cited claim
```

## The skills and their jobs

| Step | Skill | Repo | Job in this combo |
|---|---|---|---|
| 1 | verification-before-completion | [obra/superpowers](https://github.com/obra/superpowers) | Made the run test, search or count before writing each claim down |
| 2 | writing-beats (in-progress folder, not in the plugin) | [mattpocock/skills](https://github.com/mattpocock/skills) | Made the run settle what the reader knows, then build the write-up in order |
| 3 | unslop | [jiroamato/pstack](https://github.com/jiroamato/pstack) | Made the run rewrite the prose in plain, active sentences with one name per thing |

## The handover

1. Verification left `facts.json` with 9 claims about `projects/10-twilio-twin`, each with an id, a sentence and a path. The first version described ticket waves.
2. writing-beats turned those claims into `WRITEUP.md`, cited as `[c1]` to `[c9]`, under the five required sections.
3. unslop edited the wording and kept the claim ids and numbers.
4. `node projects/03-writeup-check/check.mjs` is the last gate. It exits 1 on any problem.

## Where they pull against each other

- writing-beats wants a person to pick each beat from 2 or 3 candidates. Nobody could answer, so the run chose alone and showed no candidates.
- writing-beats wants one beat per write, with the file read again before each. The run did this only in part: the last three sections went in with one edit.
- writing-beats lets an article find its shape. A submission has fixed sections, so each section got its place in advance.
- Verification wants proof for every claim. The Problem section's background on Twilio has no claim, and the script does not notice.

## What the build showed

- After step 1 the check exited 1 with two number mismatches, because the old write-up no longer matched the new facts.
- Rewriting the write-up also broke one line of a test that quoted the old sentence. The line was updated.
- No claim says AI wrote the twin: nothing read in the run proved it. The "How AI was used" section says so.
- `check.mjs` needed no change. One test was added that runs it as a command and checks both exit codes. 6 of 6 tests pass.
- The script only checks that an evidence path exists. The claim that 26 tests pass cites one test file, but the tests are in two.
- By the code, numbers written as words still pass, and so does a claim with no number and no citation.
- A test of the whole setup later that day found that every write-up was held against the example's facts. Now the command reads the `facts.json` next to yours, and a seventh test covers it.
- Not run here: a person choosing beats, and a check of the twin's receipt logging.

## What to type

Each line is its own message, in this order:

```text
/superpowers:verification-before-completion list every claim I want to make about <project> with the command or file that proves it
/writing-beats turn the proven claims into a short write-up, beat by beat
/pstack:unslop <write-up file>
```

`node projects/03-writeup-check/check.mjs WRITEUP.md` must exit 0 before you hand it in.

It wants a `facts.json` next to the write-up: the sections the event asks for, and every claim with the file that proves it. The example in the folder shows the shape.

## Fits when

- The submission asks for a written description with required sections, in any medium.
- ai_tools is judged, or the submission asks how AI was used, and each statement needs evidence in the repository.
- The write-up quotes numbers, such as test counts or sizes, that a judge could check against the code.

[All examples](../README.md)
