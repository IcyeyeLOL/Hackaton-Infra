<!-- Copied from a note. Change the note, then run: node core/events.mjs readmes -->

# 27 Point and Fix

![Screenshot: Point and Fix](preview.png)

One skill lets a person point at things on a page, one fixes them by exact visual rules, and one refuses to call it done without fresh proof. A script keeps any point from being dropped silently.

**Pattern:** [Gate](../README.md#eight-ways-skills-combine). **Check:** `node --test "projects/27-point-and-fix/*.test.mjs"` (7 tests)

## What it prints

```console
$ node projects/27-point-and-fix/points.mjs
1. done: icon (padding: 12px; border-radius: 28px)
2. done: graphic in button "Reserve" (.reserve svg { width: 18px; height: 18px; })
3. done: button "Reserve" (@media (hover: hover))
4. done: paragraph: "Shed locked or a tool gone? Please call ..." (<span style="white-space: nowrap">555-0142</span>)
5. declined: button "Free today" (Switching the filter is a frequent, routine action, so the cards should change instantly. The better-ui rules give such switches no expressive motion or stagger, and set bounce to 0 always.)
5 points, 0 open
```

## The skills and their jobs

| Step | Skill | Repo | Job in this combo |
|---|---|---|---|
| 1 | agentation | [23jmo/jmo-skills](https://github.com/23jmo/jmo-skills) | Point: a toolbar on the page that copies the points as text |
| 2 | better-ui | [23jmo/jmo-skills](https://github.com/23jmo/jmo-skills) | Fix: apply exact polish rules, decline what they forbid |
| 3 | verification-before-completion | [obra/superpowers](https://github.com/obra/superpowers) | Gate: fresh evidence before any claim |

## The handover

1. agentation 3.1.2 went into a copy of the page in a throwaway folder, for copy and paste only, without its server. The skill is written for Next.js. Here a small React file puts the toolbar on a plain page.
2. A script stood in for a person. It opened the page in a browser, clicked on five things and typed what somebody would say about them. `preview.png` shows the fifth point, `feedback.md` is what the copy button gave.
3. better-ui made `page.html` (four lines changed) and `answers.json`. Then both pages were compared again and `points.mjs` was written.

## Where they pull against each other

- Point 5 asked for cards that bounce in on every filter switch. better-ui rules that out, so it was declined.
- better-ui wants a press scale of 0.96 on buttons. Nobody pointed at it and only the points were to change, so it was not added.
- Point 4, the breaking phone number, belongs to another typography skill by better-ui's own text. It was fixed anyway.

## What the build showed

- 4 points done, 1 declined, 0 open.
- verification-before-completion found no fault in the four fixes. It asked for a second look at both pages and for a test: a proof that already stood on the old page does not count.
- A proof only shows that new text is there. It does not show that the fault is gone. So the page was opened again afterwards: the phone number broke at five of six widths before and at none now, and the arrow and the corners sit right.
- What the toolbar copies names the element and its place on the page, not the file and the line. That was enough to find all five.
- With the toolbar open the page contacted only itself and Google Fonts.
- The HTML pages take the project over the 120 line guide.
- Not tried: a tap on a real phone, and a person instead of the script.

## What to type

Each line is its own message, in this order:

```text
/jmo-workflow:agentation <page folder>, for copy and paste only, no server
/jmo-workflow:better-ui the points in <feedback file>, for <page>
/superpowers:verification-before-completion every point in <feedback file>, look at both pages
```

Then `node projects/27-point-and-fix/points.mjs <answers.json>` must exit 0.

## Fits when

- medium is web and a person can open the page and point at what is wrong.
- a judging criterion is design quality or polish.

[All examples](../README.md)
