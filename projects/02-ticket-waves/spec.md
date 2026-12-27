# Spec: Hive Line, a phone line for spoken inspections

**Status:** ready-for-agent

## Problem Statement
A beekeeper at an open hive has gloves on, sticky hands and no spare attention for a notebook. Notes written later are thin or wrong, so the next visit starts from memory.

## Solution
The beekeeper calls a number, speaks the inspection in their own words, hears it read back, and gets a written log with one entry per hive.

## User Stories
1. As a beekeeper, I want to call a number and hear a short greeting, so that I know the line is ready.
2. As a beekeeper, I want to speak in my own words, so that I do not have to learn commands.
3. As a beekeeper, I want to say the hive number, so that the entry lands on the right hive.
4. As a beekeeper, I want to be asked for a missing hive number, so that no entry is left unassigned.
5. As a beekeeper, I want to report whether I saw the queen or eggs, so that I can spot a queenless colony.
6. As a beekeeper, I want to report brood frames as a number, so that I can track colony growth.
7. As a beekeeper, I want to report honey stores, so that I know which hives need feeding.
8. As a beekeeper, I want to report pests or disease signs, so that I can act early.
9. As a beekeeper, I want to add a free remark, so that nothing unusual is lost.
10. As a beekeeper, I want anything not mentioned marked "not reported", so that the log never invents a finding.
11. As a beekeeper, I want long pauses tolerated, so that I can lift a frame mid-sentence.
12. As a beekeeper, I want the entry read back, so that I can catch a misheard number.
13. As a beekeeper, I want to correct one field by saying it again, so that I do not start over.
14. As a beekeeper, I want to interrupt the read-back, so that I can correct it at once.
15. As a beekeeper, I want to move on to the next hive in the same call, so that I call once per visit.
16. As a beekeeper, I want confirmed entries kept if the call drops, so that bad signal costs little.
17. As a beekeeper, I want an unconfirmed entry kept and marked as such, so that I can check it later.
18. As a beekeeper, I want the written log sent to my phone after the call, so that I have it at home.
19. As a beekeeper, I want each entry dated, so that I can compare visits.
20. As a beekeeper, I want to read one hive's past entries, so that I can see its trend.

## Implementation Decisions
- One module holds the conversation: it takes the caller's transcribed turns and returns what to say next and the log entries.
- Telephony, speech-to-text, text-to-speech and message sending are thin adapters around it.
- An entry holds: hive number, date, queen or eggs seen, brood frames, honey stores, pest signs, remark, and confirmed or unconfirmed.
- An unheard field stays "not reported". It is never guessed.
- An entry is saved as soon as its hive number is known and updated until confirmed.

## Testing Decisions
- One seam: the conversation module. Tests feed text turns and assert the replies and the entries, never internal state.
- Adapters are checked by hand with a test call.
- Prior art: the repo's example projects test exported functions with the built-in Node test runner.

## Out of Scope
- Advice or diagnosis, several beekeepers sharing one apiary, other languages, hive sensors, editing the log on a web page.

## Further Notes
- The seam was not confirmed by a person: the author chose it from the brief.
- Wind and gloves make mishearing likely, which is why read-back is required.
