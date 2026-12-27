<!-- Copied from a note. Change the note, then run: node core/events.mjs readmes -->

# 07 Agent-ready judge

![Screenshot: Agent-ready judge](preview.png)

One skill designs a page, two others judge it, and a script turns eight of their points into a pass or fail. The design skill alone gives a good-looking page with no repeatable check.

**Pattern:** [Maker and judge](../README.md#eight-ways-skills-combine). **Check:** `node --test "projects/07-agent-ready-judge/*.test.mjs"` (5 tests)

## What it prints

```console
$ node projects/07-agent-ready-judge/judge.mjs projects/07-agent-ready-judge/before.html
before.html: 0/8
  fail: lang
  fail: title-and-description
  fail: one-h1
  fail: main-landmark
  fail: inputs-labelled
  fail: controls-named
  fail: images-alt
  fail: no-click-here
$ node projects/07-agent-ready-judge/judge.mjs projects/07-agent-ready-judge/after.html
after.html: 8/8
```

## The skills and their jobs

| Step | Skill | Repo | Job in this combo |
|---|---|---|---|
| 1 | frontend-design | [anthropics/skills](https://github.com/anthropics/skills) | Make: plan colours, type and layout, review the plan, then build |
| 2 | web-design-guidelines | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills) | Judge the file rule by rule (`references/command.md`) |
| 3 | accessibility | [affaan-m/ECC](https://github.com/affaan-m/ECC) | Judge against WCAG 2.2 AA: contrast, targets, focus, form instructions |

## The handover

1. frontend-design rebuilt `after.html` with the same content as `before.html` (the first version had different content), in a workbench look with a new `bench.svg`.
2. web-design-guidelines listed file:line findings, all fixed: skip link, scroll margin, hover and touch styles, email spellcheck, heading wrap, Title Case, button label, numeral, theme colour, image priority.
3. accessibility found one gap: nothing said both fields were required.
4. `judge.mjs` now also fails unnamed `input` buttons and image inputs, accepts `aria-labelledby` names, and gives a run command that works from the repo root.

## Where they pull against each other

- The Vercel rules ask for Title Case headings and buttons; frontend-design asks for sentence case. This time Title Case won, because the step was to fix what the judge found.
- The Vercel rules also list `overscroll-behavior: none`. It was not added, since it would disable swipe-back on a sign-up page.
- A script pass is not an accessibility pass: it checks no contrast, focus or target size.

## What the build showed

- `before.html` scored 0 of 8 (exit 1) and `after.html` 8 of 8. The faults in the first one are deliberate.
- All 5 tests pass, including new ones for input buttons and the exit code.
- Computed contrast: text on background 12.38 to 1, button text 7.75 to 1, headline and links 6.24 to 1.
- Opened in a browser after the rebuild at 1280x720 and 375x667. The headings asked for Rockwell, which the computer did not have, so they showed as Times. Now Rokkitt and Karla by link. Lesson: a font you name is not a font you have.
- Not run: client confirmation, screen reader and zoom checks. AA conformance is unverified.
- The unsaved-changes warning and inline errors need script and were left out.
- The same agent made and judged, so this is not an independent review.
- Code outside the tests is about 145 lines with HTML and SVG, over the 120 guide.
- The script is regex based. It suits your own small pages, not arbitrary HTML.

## What to type

Each line is its own message, in this order:

```text
/example-skills:frontend-design redo <page>, same content
/web-design-guidelines <page>
/ecc:accessibility <page>, WCAG 2.2 AA
```

`node projects/07-agent-ready-judge/judge.mjs <page.html>` before and after, then open the page.

## Fits when

- medium is web or agentic-web: labelled fields and named controls are what a browser agent reads.
- a judging criterion is accessibility or design quality, and the submission includes a landing or sign-up page.

[All examples](../README.md)
