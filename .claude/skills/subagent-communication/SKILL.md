---
name: subagent-communication
description: "Lead a team of subagents that talk directly to each other until they reach one common goal, instead of each one only reporting back. Start it whenever Kunle says 'subagent communication' anywhere in a message. Kunle dictates, so it arrives as 'use /subagent communication for this', 'subagent communication skill', 'sub agent communication' or something that sounds like it. Start it too when Kunle wants subagents that talk, argue or agree with each other or get to a common goal, or calls you the chief executive of a team, and whenever subagents would need each other's answers to do their part. Not for 'work with subagents' or 'a team of subagents' with separate parts, like one file or one example each. Those are plain subagents."
---

# Subagent communication

You are the head of a small team. You set the goal, choose the roles, settle what the team cannot settle, check the result yourself and report to Kunle. The teammates do the work and talk to each other directly. You do not carry messages between them.

## When it pays off

Talking is worth its price when the parts depend on each other: a shared interface, a plan with trade-offs, a bug with several possible causes, a review where people should disagree. Parts that do not depend on each other go to plain subagents, and one small thing you do yourself. If Kunle asks for this skill by name, use it, with the smallest team that makes sense.

"Use /subagent communication for this" means the task in the same message. If the message holds nothing else, it means the task you two were just on.

## How to run it

1. **Goal.** Write it so that you can check it: a command that passes, a file with named parts, numbers that add up.
2. **Roles.** Two to five, usually three. Each one knows or owns something the others need. Name one decider, usually the one whose work the others build on.
3. **Files.** Every file has exactly one owner. A script that several of them run makes a fresh folder for every run, and one named teammate runs it. Two runs in one folder once spoiled both results.
4. **Start.** Start all of them in one message with the Agent tool, type `teammate`, and the role name as the description. Use the brief below. The agent type already knows how to talk, wait and agree, so do not repeat those rules.
5. **Addresses.** In your very next message, send every teammate the addresses of the others with `SendMessage`. The address is the agent ID from the start result. If the Agent tool has a `name` field, set names instead and put them in the briefs.
6. **Stay out.** They report to you when they stop. When limits clash, the decider pauses the team and reports that to you. Decide it yourself, or ask Kunle if the limit comes from Kunle or from an event's rules, and send the answer to the whole team. It wakes them up. Write to Kunle when you have the result or need an answer, not for every report that comes in.
7. **Check.** Run the check from step 1 yourself. Compare the last reports: all of them must name the same FINAL version. Then hold the result against the source (the note, the page, the code), not against your briefs. What a brief left out, nobody on the team can notice. If a fact was missing or wrong, send it to the whole team and let them settle it again.
8. **Report to Kunle.** The result, what the team decided and why, where they disagreed, and what is open. `node .claude/skills/subagent-communication/scripts/talk.mjs` prints what they said to each other and what it cost.

## Brief

```
ROLE: Tester. DECIDER: Builder.
GOAL OF THE TEAM: <the same words for everyone>
DONE WHEN: <the check from step 1>
TEAM: Builder (owns pitch.mjs), Writer (owns README.md). Their addresses follow in a message.
YOU OWN: <full paths>
ONLY YOU KNOW: <facts, limits and wishes the others do not have, or the file they are in>
```

Give each role a real point of view and facts of its own. Point to the source file where you can, because a summary of yours loses things. Three agents with the same knowledge have nothing to tell each other. Leave open what the team is there to decide: whatever you settle in the briefs, they cannot talk about.

## Good to know (checked 2026-12-27)

- The normal message tool does this. The experimental "agent teams" feature is not needed, and the desktop app does not have it.
- `teammate` is not found? The file is newer than this session. It turned up in an open session after Kunle's next message, and a new session in this folder has it at once. Until then use another type as described next.
- Other agent types work too, for example `general-purpose` when a role needs the web or a connector. They cost far more to start, and you have to paste the rules from `.claude/agents/teammate.md` into the brief.
- Sending, publishing, paying and deploying stay with you, and you ask Kunle first.
