---
name: animation-team
description: Makes a short, original, seamless looping animation (MP4, GIF, still PNG) drawn entirely by code, the way Kunle's animation team does it - brief, several different ideas, one builder, scripted checks, a fresh reviewer. Use for an animated graphic, hero animation, animated logo or title, product or "how it works" animation, pitch-deck or demo-video visual, or a social post graphic, for any project or hackathon. Needs only node, ffmpeg and a Chromium browser; no image generation, no paid credits.
---

# Animation team

One HTML page with a function `draw(seconds)` that paints any moment. A script calls it for every frame and exports the files. Nothing is filmed, generated or bought, so every pixel can be changed later.

## Pick the size of the job first

| Size | When | Who |
|---|---|---|
| S | small accent, tight on tokens or time | you alone: brief, 3 one-line ideas, build, checks. Then one fresh reviewer if it goes public |
| M (default) | anything people will judge you by | you write the brief and 3 ideas in words, pick one, build it, one fresh reviewer |
| L | the one hero piece, or the person did not like the last one | researcher (only if real brands are involved), 3 or 4 designers each building one idea at the same time, the person picks, one finisher, one fresh reviewer |

Don't run L by habit: four designers cost four times the tokens. Roles and ready-to-send briefs: `references/TEAM.md`.

## Steps

1. **Brief.** Copy `references/BRIEF-TEMPLATE.md` into the project and fill it in, in the person's own words. Exact text, facts and numbers go here. If a number is unsure, check it now.
2. **Ideas before code.** At least three that differ in subject, layout and colours, not three versions of one. Each is one sentence a stranger would get. Test: could this picture be about anything else? Then it is too generic.
3. **Copy `starter/`** to a folder in the project (never work inside this skill), set size and length in BOTH `anim.json` and the top of `index.html` (`W`, `H`, `DUR`; the tool stops if they differ), and build. Read `references/TECH.md` first: it holds the page contract and the traps we hit.
4. **Look early, look often.**
   ```
   node <skill>/scripts/animate.mjs sheet <folder>     8 moments + phone width, a few seconds
   node <skill>/scripts/animate.mjs still <folder> 3.2 one moment, full size
   ```
   Open the pictures and look at them. Do it at least twice before the full recording.
5. **Build.** `node <skill>/scripts/animate.mjs build <folder>` writes MP4, GIF, PNG and contact sheet to `<folder>/out/` and runs the checks. FAIL means fix it. WARN means go and look at that moment.
6. **Fresh reviewer.** Someone who built none of it, using the brief in `references/TEAM.md`. Fix every MUST FIX, then look again.
7. **Show it playing**, not described: `node <skill>/scripts/animate.mjs serve <folder>`. Say plainly what is not confirmed. The person decides; "the reviewer passed it" is not their yes.

## Rules that are not negotiable

- **New means new.** The examples show skill level, not a template. A new job gets a new idea, layout and colours taken from its own subject. Relabelling an old one was rejected outright.
- **Only true words.** Every word and number comes from the brief. Real logos, unaltered, or plain text. Never draw or guess a logo, and never suggest a company sponsors or endorses you.
- **Text never moves**, and is readable the whole loop. Objects move.
- **One leading action at a time.** No bouncing, growing, flashing or drifting for its own sake.
- **Frame 0 is a finished picture.** It is the preview people see before it plays.
- **Don't claim a check you did not do.**

## Files

- `references/TEAM.md` roles, briefs to copy, what each person needs
- `references/CRAFT.md` what makes one look good, and what got rejected
- `references/TECH.md` page contract, loop maths, WebGL, exporting, traps
- `references/CHECKS.md` what the script checks and what only eyes can check
- `references/BRIEF-TEMPLATE.md`
- `starter/` plain working page to copy
- `examples/` three finished ones with full source, and four ideas for one brief
