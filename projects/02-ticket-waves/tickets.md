# 01: Speak a remark about a hive and get a dated log entry

**What to build:** the beekeeper calls, hears a greeting, says a hive number and a remark in their own words, and a dated entry for that hive is written. If no hive number is heard, the line asks for it.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] A test call produces one dated entry with the hive number and remark
- [ ] A turn without a hive number is answered with a question for it
- [ ] Runs without a phone: `converse(turns, today)` takes text turns and returns the replies and entries

# 02: Record the inspection findings

**What to build:** queen or eggs, brood frames, honey stores and pest signs spoken in the call appear as fields in the entry, even with long pauses between them.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] Each spoken finding lands in its field
- [ ] A finding not mentioned reads "not reported"
- [ ] A long pause does not end the entry

# 03: Read the entry back and confirm it

**What to build:** the beekeeper hears the entry and says yes to confirm it.

**Blocked by:** 02

**Status:** ready-for-agent

- [ ] The read-back names every field
- [ ] An entry never confirmed is kept and marked unconfirmed

# 04: Correct a field, also by interrupting

**What to build:** the beekeeper says one field again, during or after the read-back, and only that field changes.

**Blocked by:** 03

**Status:** ready-for-agent

- [ ] Speech during the read-back stops it
- [ ] The corrected entry is read back again

# 05: Inspect several hives in one call

**What to build:** after confirming, the beekeeper goes on to the next hive, and confirmed entries survive a dropped call.

**Blocked by:** 03

**Status:** ready-for-agent

- [ ] One call yields one entry per hive
- [ ] Hanging up mid-entry keeps the confirmed ones

# 06: Send the written log to the beekeeper's phone

**What to build:** after the call, the beekeeper receives the log as a message.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] One call with entries sends one message

# 07: Read a hive's past entries

**What to build:** the beekeeper asks for one hive's log and sees its entries oldest first.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] Only that hive's entries are listed, in date order

# Inspection Findings Implementation Plan (ticket 02 only)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** spoken findings become entry fields without inventing any. This is the riskiest ticket: a wrong field looks just as trustworthy as a right one.

**Architecture:** the conversation module from ticket 01 joins the caller's turns and matches a small fixed vocabulary. No match means "not reported".

**Tech Stack:** Node ES modules, `node:test`, no dependencies.

**Spec:** spec.md

## Global Constraints

- "An unheard field stays "not reported". It is never guessed."
- Tests feed text turns and assert replies and entries, never internal state.

## Review Focus

- Negation ("no sign of the queen") gives "no", not "yes".
- Honey frames are not counted as brood frames.
- A later correction of the same finding wins.
- A hedge ("I think I saw the queen") stays "not reported".
- A misheard number ("for frames of brood") stays "not reported".

## Task 1: Findings in the entry

**Files:** modify `conversation.mjs`; test `findings.test.mjs`.

**Interfaces:**
- Consumes (ticket 01): `converse(turns: string[], today: string): { replies: string[], entries: Entry[] }`
- Produces: `Entry.queen` ("yes" | "no" | "not reported"), `Entry.broodFrames` (number | "not reported"), `Entry.honey` ("low" | "ok" | "full" | "not reported"), `Entry.pests` ("mites" | "wax moth" | "beetles" | "none" | "not reported")

- [ ] **Step 1: Write the failing test**

```js
import test from "node:test";
import assert from "node:assert/strict";
import { converse } from "./conversation.mjs";

const entry = (...turns) => converse(["hive 3", ...turns], "2030-05-01").entries[0];
const has = (turns, fields) => assert.partialDeepStrictEqual(entry(...turns), fields);

test("findings across pauses", () => has(["saw eggs", "six frames of", "brood", "honey is low", "some mites"],
  { queen: "yes", broodFrames: 6, honey: "low", pests: "mites" }));
test("silence is not a finding", () => has(["calm bees"],
  { queen: "not reported", broodFrames: "not reported", honey: "not reported", pests: "not reported" }));
test("negation", () => has(["no sign of the queen", "no mites"], { queen: "no", pests: "none" }));
test("honey frames are not brood", () => has(["four frames of honey and six of brood"], { broodFrames: 6 }));
test("later wins", () => has(["five frames of brood", "no, seven frames of brood"], { broodFrames: 7 }));
test("hedge", () => has(["I think I saw the queen"], { queen: "not reported" }));
test("misheard number", () => has(["for frames of brood"], { broodFrames: "not reported" }));
```

- [ ] **Step 2:** run `node --test findings.test.mjs`, expect failures on the missing fields.
- [ ] **Step 3:** fill the four fields inside `converse`. Numbers are digits or the words zero to twenty.
- [ ] **Step 4:** run the same command, expect 7 passes.
