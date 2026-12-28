<!-- Copied from a note. Change the note, then run: node core/events.mjs readmes -->

# 27 examples

How skills from different repos feed each other, who wins when they disagree, and small builds that show it. All of them were made with the installed skills, called by name, and their notes say what each skill changed.

<p>
  <a href="04-hero-page"><img src="04-hero-page/preview.png" width="49%" alt="Hero page"></a>
  <a href="06-pitch-deck"><img src="06-pitch-deck/preview.png" width="49%" alt="Pitch deck"></a>
  <a href="07-agent-ready-judge"><img src="07-agent-ready-judge/preview.png" width="49%" alt="Agent-ready judge"></a>
  <a href="17-palette-arena"><img src="17-palette-arena/preview.png" width="49%" alt="Palette arena"></a>
  <a href="26-motion-check"><img src="26-motion-check/preview.png" width="49%" alt="Motion Check"></a>
  <a href="27-point-and-fix"><img src="27-point-and-fix/preview.png" width="49%" alt="Point and Fix"></a>
</p>

## Eight ways skills combine

| Pattern | How it works | It fails when | Builds |
|---|---|---|---|
| **Relay** | One skill leaves a file, the next one reads it | The file is vague, so the next skill guesses | [01](01-idea-scorecard), [02](02-ticket-waves), [03](03-writeup-check), [25](25-plain-spec) |
| **Engine and brake** | One skill pushes for more, another cuts it back | Nobody said which one wins on this screen or file | [04](04-hero-page), [05](05-mini-mcp-server), [06](06-pitch-deck) |
| **Maker and judge** | One skill makes it, a different one checks it against its own list | The judge has opinions instead of a list | [07](07-agent-ready-judge), [08](08-prompt-duel), [09](09-judge-panel), [26](26-motion-check) |
| **Twin** | A fake of the outside service, so you can build and demo without it | The fake is kinder than the real thing | [10](10-twilio-twin), [11](11-demo-tape), [24](24-call-flow-walker) |
| **Detective** | Cheap check first, the expensive one only on doubt. Reproduce before you fix | You fix the symptom because the demo is close | [12](12-budget-router), [22](22-deadline-board), [23](23-voice-intent) |
| **Ledger** | A log runs beside the work and feeds the write-up, the next session and the next event | Rows without evidence get in | [13](13-ai-process-log), [14](14-lessons-loop), [15](15-handoff-pack) |
| **Parallel lanes** | Several workers or several versions at once, then one merge or one winner | Two lanes touch the same file | [16](16-lane-planner), [17](17-palette-arena), [18](18-hedged-request) |
| **Gate** | Nothing counts as done until a check says so | An old pass is accepted after the code changed | [19](19-ship-gate), [20](20-secret-gate), [21](21-speed-gate), [27](27-point-and-fix) |

## Pick by what the event is like

Look at the event note, then at this table. It works for an event nobody has heard of yet.

| The event | Start with | What is missing |
|---|---|---|
| No idea chosen yet | [01](01-idea-scorecard) | A person who has the problem. No skill can invent one |
| The idea is chosen, but how it should work is still in your head | [25](25-plain-spec) | The answers. Only you can give them |
| Under a week of building, or several people | [02](02-ticket-waves), [16](16-lane-planner), [15](15-handoff-pack) | |
| Judges how you used AI, or asks you to disclose it | [13](13-ai-process-log) from the first hour, then [03](03-writeup-check) | |
| `medium: voice` | [23](23-voice-intent), [24](24-call-flow-walker), [10](10-twilio-twin), [18](18-hedged-request) | A live call. No skill here knows a phone provider |
| `medium: agentic-web` or `devtool` | [07](07-agent-ready-judge), [05](05-mini-mcp-server) | A real client that calls the server |
| `medium: web` | [04](04-hero-page), [17](17-palette-arena), [07](07-agent-ready-judge), and at the end [26](26-motion-check), [27](27-point-and-fix) | Accounts, database and deploy |
| `medium: performance` | [21](21-speed-gate) | |
| `medium: xr` | [17](17-palette-arena) and [06](06-pitch-deck) for the look and the pitch | Everything about the headset |
| The product calls a model | [12](12-budget-router), [08](08-prompt-duel), [23](23-voice-intent) | The loop with tool calls |
| The demo leans on a paid or shaky service | [11](11-demo-tape), [10](10-twilio-twin) | |
| Hands in a public repository | [20](20-secret-gate), [19](19-ship-gate) | |
| Hands in a deck or gives a pitch | [06](06-pitch-deck), [03](03-writeup-check) | |
| The demo runs and there are hours left | [09](09-judge-panel) | A judge who is not a model |

## The builds

Code is in `projects/` in the code folder, plain Node, nothing to install. All of them together: `node --test "projects/**/*.test.mjs"`. Each note begins with what to type and what you then see.

| # | Build | What it gives you | Skills, in order | Medium | Tests |
|---|---|---|---|---|---|
| 01 | [Idea Scorecard](01-idea-scorecard) | Ranks ideas against the criteria and drops the ones that fail a knockout | `office-hours`, `grilling`, `council` | any | 7 |
| 02 | [Ticket Waves](02-ticket-waves) | Groups tickets into waves that can start at the same time, and shows the longest chain | `to-spec`, `to-tickets`, `writing-plans`, `principle-sequence-verifiable-units` | any | 9 |
| 03 | [Writeup Check](03-writeup-check) | Fails a write-up with a missing section, a wrong number or a claim without evidence | `verification-before-completion`, `writing-beats`, `unslop` | any | 7 |
| 04 | [Hero Page](04-hero-page) | A one-file product page with its own look | `frontend-design`, `ponytail`, `web-design-guidelines` | web | 6 |
| 05 | [Mini MCP Server](05-mini-mcp-server) | A tiny tool server that lets another agent search and read notes | `mcp-builder`, `mcp-server-patterns`, `karpathy-guidelines` | devtool, agentic-web | 4 |
| 06 | [Pitch Deck](06-pitch-deck) | A six-slide pitch in one file, with limits on words and talk time | `frontend-slides`, `theme-factory`, `unslop` | any | 5 |
| 07 | [Agent Ready Judge](07-agent-ready-judge) | Turns eight points about a page into pass or fail, before and after a redesign | `frontend-design`, `web-design-guidelines`, `accessibility` | web, agentic-web | 5 |
| 08 | [Prompt Duel](08-prompt-duel) | Says which of two prompts is better, or that it is too close to call | `arena`, `eval-harness`, `eval-plan` | any | 10 |
| 09 | [Judge Panel](09-judge-panel) | Three model judges score the project, a script says what to fix first | `council`, `interrogate`, `plan-ceo-review` | any | 7 |
| 10 | [Twilio Twin](10-twilio-twin) | A phone answer service plus a fake Twilio that calls it, before you own a number | `digital-twin`, `test-driven-development`, `security-review` | voice | 26 |
| 11 | [Demo Tape](11-demo-tape) | Records API answers and plays them back with the network off | `digital-twin`, `content-hash-cache-pattern`, `principle-make-operations-idempotent` | any | 8 |
| 12 | [Budget Router](12-budget-router) | Cheap model first, a stronger one on doubt, never over budget | `claude-api`, `cost-aware-llm-pipeline`, `ponytail` | any | 7 |
| 13 | [AI Process Log](13-ai-process-log) | One row per decision with its evidence, turned into a page for the judges | `show-me-your-work`, `retro`, `karpathy-guidelines` | any | 4 |
| 14 | [Lessons Loop](14-lessons-loop) | A mistake made twice becomes a rule, with a test or hook to stop it | `retro`, `continuous-learning`, `principle-encode-lessons-in-structure` | any | 6 |
| 15 | [Handoff Pack](15-handoff-pack) | A handoff of at most 60 lines, built from git, open shortcuts and a small state file | `handoff`, `context-save`, `strategic-compact` | any | 5 |
| 16 | [Lane Planner](16-lane-planner) | Shows which tasks can run side by side and which would touch the same file | `dispatching-parallel-agents`, `principle-separate-before-serializing-shared-state`, `implement-spec` | any | 8 |
| 17 | [Palette Arena](17-palette-arena) | Five palettes on the same screen, the unreadable ones thrown out first | `design-shotgun`, `theme-factory`, `web-design-guidelines` | web | 5 |
| 18 | [Hedged Request](18-hedged-request) | Asks a second source when the first is slow and takes the first good answer. Reads only | `architect`, `test-driven-development`, `latency-critical-systems` | voice, web | 16 |
| 19 | [Ship Gate](19-ship-gate) | GO or NO-GO from your own checks, and an old pass does not count | `verification-before-completion`, `build-check`, `principle-prove-it-works` | any | 8 |
| 20 | [Secret Gate](20-secret-gate) | Finds keys, passwords and a loose .env before a repository goes public | `security-review`, `git-guardrails-claude-code`, `careful` | any | 10 |
| 21 | [Speed Gate](21-speed-gate) | Says FASTER, SLOWER or NOISE when you change something for speed | `vercel-react-best-practices`, `benchmark-optimization-loop`, `principle-explain-the-number` | web, devtool | 5 |
| 22 | [Deadline Board](22-deadline-board) | Deadlines from many time zones, soonest first, in your own time. The model for core/events.mjs | `systematic-debugging`, `diagnosing-bugs`, `principle-fix-root-causes` | any | 8 |
| 23 | [Voice Intent](23-voice-intent) | Reads what a caller wants with rules, and asks a model only on doubt | `regex-vs-llm-structured-text`, `domain-modeling`, `principle-boundary-discipline` | voice | 7 |
| 24 | [Call Flow Walker](24-call-flow-walker) | Walks a phone menu, reports dead ends and prints the calls to read aloud | `principle-model-the-domain`, `click-path-audit`, `prototype` | voice | 6 |
| 25 | [Plain Spec](25-plain-spec) | Questions you about a feature, writes it down in plain English and lists what is still open | `interview`, `intent-driven-development`, `ste` | any | 6 |
| 26 | [Motion Check](26-motion-check) | Finds eight motion faults on a page, such as a colour that stays on after a tap | `frontend-design`, `animate`, `better-ui` | web | 5 |
| 27 | [Point and Fix](27-point-and-fix) | Click on what is wrong and say it. Every point ends up fixed, or declined with a reason | `agentation`, `better-ui`, `verification-before-completion` | web | 7 |

They are examples, not products. Each note has a part called "What the build showed" that lists what was not tried.

## Calling a skill

- **Many start only when you type them.** That covers most of pstack, and Matt Pocock's `grill-me`, `to-spec`, `to-tickets`, `implement`, `handoff` and `retro`, and Jmo's `codex`. "Use grill-me, then to-tickets" in a sentence does not start them. Type one per message.
- **Type the full name.** Skills from a plugin carry its name: `/pstack:unslop`, `/mattpocock-skills:grill-me`, `/superpowers:systematic-debugging`, `/ecc:security-review`, `/example-skills:frontend-design`, `/ponytail:ponytail`, `/jmo-workflow:animate`. Skills in a folder do not: `/web-design-guidelines`, `/gstack-office-hours`.
- **Every combo note has a block "What to type"** in the right order. `node core/kit.mjs` checks that each of those lines still starts a skill. Run it after an update, because repos rename skills.
- **Subagents could not load skills in our runs.** Type them in the main session.

## Who wins when two skills disagree

For a build of one to three days.

| The disagreement | Winner |
|---|---|
| Approve a design first (Superpowers `brainstorming`) or build the smallest version (`ponytail`) | Ponytail, except for the data schema, an external API contract or the core architecture |
| A failing test before all code (Superpowers `test-driven-development`) or one small check after (`ponytail`) | Test first for bugs and for logic where a wrong answer loses money, data or access. One small check for the rest |
| Ask when unsure (`karpathy-guidelines`) or never wait for the human (pstack `principle-never-block-on-the-human`) | Cheap to reverse: decide, say so, continue. Anything else: ask |
| Visual ambition (`frontend-design`) or fewest lines (`ponytail`) | `frontend-design` on the screens judges see, ponytail everywhere else |
| Sentence case (`frontend-design`) or Title Case (`web-design-guidelines`) | Write the choice into the brief. Otherwise the later step wins, as in [04](04-hero-page) and [07](07-agent-ready-judge) |
| Cover the whole API (`mcp-builder`) or keep it simple (`karpathy-guidelines`) | Only the tools the demo calls |
| Every fitting transition (`vercel-react-view-transitions`) or one strong moment (`frontend-design`) | One strong moment |
| Exact motion values from `animate` or from `better-ui` | The one you type last. Both agree on what matters more: what people use all day does not move |
| Three skills that question you (`office-hours`, `grilling`, `interview`) | One per idea. `office-hours` to choose it, `interview` for how one feature should work |
| Several reviewers (gstack `/review`, Matt Pocock `code-review`, `ponytail-review`, pstack `interrogate`) | One reviewer per change. Repeated findings cost time |
| Two drivers (Superpowers, `poteto-mode`, gstack planning, ECC commands) | One per session, chosen before you start |

## What the builds taught us

**A green test is where looking starts, not where it ends.** Every one of these passed its tests first:

- One link to a folder outside made every search fail ([05](05-mini-mcp-server)). The first version had passed its own tests.
- A stock theme passed every check and looked like everybody else's deck ([06](06-pitch-deck)). A phone number broke in the middle on a phone ([04](04-hero-page)). A page showed Times because the PC did not have the font it named ([07](07-agent-ready-judge)). Only opening the page showed these.
- The model judges cited a wrong line range and two wrong line counts ([09](09-judge-panel)). Somebody had to open the files to see it.
- An unsigned upload that broke off halfway would have stopped the phone server ([10](10-twilio-twin)).
- The ship gate said GO for test files that skipped everything ([19](19-ship-gate)).
- A curly apostrophe turned "I don't want to cancel" into a cancel ([23](23-voice-intent)).
- On three pages a colour stayed on after a tap on a phone ([04](04-hero-page), [07](07-agent-ready-judge), [17](17-palette-arena)). Nobody saw it until a later build brought a checker for exactly that ([26](26-motion-check)).
- When clocks go back, one hour happens twice. The deadline board showed the later one ([22](22-deadline-board)), and the same mistake sat in our own core tool.

**Skills pull against each other, and the last one wins.** `ponytail` removed what the ECC skill had just added ([12](12-budget-router)), and `karpathy-guidelines` removed most of what `mcp-builder` had added ([05](05-mini-mcp-server)). That is the pattern working, if you chose the order on purpose. Put the brake last.

**A skill can add nothing.** Several said so themselves. The plain English step changed the order of a spec, but neither its open questions nor the length of its sentences ([25](25-plain-spec)). Two or three well chosen ones beat six.

**What the kit cannot do:**

- No skill checks webhook signatures, knows a phone provider or knows a headset.
- `git-guardrails-claude-code` lets everything through when `jq` is missing, and it never sees `git -C <folder> push` ([20](20-secret-gate)).
- A council without subagents is one opinion in four voices ([01](01-idea-scorecard)).
- ECC marks its own `continuous-learning` as replaced by v2, and its price table for models is old ([12](12-budget-router), [14](14-lessons-loop)).
- A pass mark you set after seeing the results is only a starting point for next time ([08](08-prompt-duel)).

**Write-ups go stale.** When a project changes, its write-up is wrong until somebody runs the check again ([03](03-writeup-check)).

## Make your own combo

Three questions, in this order:

1. **What does the first skill leave behind?** A file, a list or a number. If the answer is "a good conversation", there is no handover.
2. **Who is allowed to say no?** Name the brake, judge or gate before you start.
3. **What would prove it worked?** A command and its output. If you cannot name one, the combination is decoration.

Then try it once on something small and add a note next to the others, with `medium:` in its frontmatter so `plan` can find it.

[Front page](../README.md)
