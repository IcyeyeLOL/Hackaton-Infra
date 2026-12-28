<!-- Copied from a note. Change the note, then run: node core/events.mjs readmes -->

# 26 Motion Check

![Screenshot: Motion Check](preview.png)

One skill designs a reservation page for an invented tool library, a second decides what may move, a third polishes it. A script then checks the CSS for eight motion faults.

**Pattern:** [Maker and judge](../README.md#eight-ways-skills-combine). **Check:** `node --test "projects/26-motion-check/*.test.mjs"` (5 tests)

## What it prints

```console
$ node projects/26-motion-check/check.mjs projects/26-motion-check/faulty.html projects/26-motion-check/page.html
projects/26-motion-check/faulty.html:4 transition-all
projects/26-motion-check/faulty.html:4 no-reduced-motion
projects/26-motion-check/faulty.html:5 from-nothing
projects/26-motion-check/faulty.html:6 ease-in
projects/26-motion-check/faulty.html:7 moves-layout
projects/26-motion-check/faulty.html:7 no-reduced-motion
projects/26-motion-check/faulty.html:8 too-slow
projects/26-motion-check/faulty.html:8 no-reduced-motion
projects/26-motion-check/faulty.html:9 hover-on-touch
projects/26-motion-check/faulty.html:10 will-change-all
projects/26-motion-check/faulty.html: 10 fault(s)
projects/26-motion-check/page.html: 0 fault(s)
```

## The skills and their jobs

| Step | Skill | Repo | Job in this combo |
|---|---|---|---|
| 1 | frontend-design | [anthropics/skills](https://github.com/anthropics/skills) | Make: the look and the page, with no motion yet |
| 2 | animate | [23jmo/jmo-skills](https://github.com/23jmo/jmo-skills) | Decide per element whether it moves, then add the motion |
| 3 | better-ui | [23jmo/jmo-skills](https://github.com/23jmo/jmo-skills) | Judge the polish, fix it, settle differing values |

## The handover

1. frontend-design built `page.html`: a yellow drill over its painted outline on a pegboard, seven native radio days, a ticket shaped like a loan tag.
2. animate kept the day buttons still. It gave Reserve a press (0.97, 160 ms) and the ticket an entrance (240 ms). Keyboard use gets no motion.
3. better-ui changed the press to 0.96 and 150 ms, moved motion under `no-preference`, kept the chosen day visible in forced colors and removed the tap flash.
4. `check.mjs`, `faulty.html` and the tests were written after the third skill.

## Where they pull against each other

- Press: better-ui won with 0.96 and 150 ms, as its values are exact. animate's easing curve stayed.
- Entrance: better-ui staggers parts 100 ms apart with blur. animate's single 240 ms entrance won, since reserving is routine.

## What the build showed

- All 5 tests pass. `faulty.html` gives 10 findings covering all eight faults, `page.html` gives none.
- That clean result is weak proof, because the same agent wrote the page and then the checker. So the checker also ran on the older examples. It found a real fault in three of them (04, 07, 17): a hover style that stays on after a tap on a phone. All three are fixed.
- It raised one false alarm there. The progress bar of the pitch deck (06) may start at zero width, so `from-nothing` now only means things that grow out of a point.
- Opened in a browser afterwards, at 1280x800 and 375x667: the fonts load and nothing scrolls sideways. With a mouse the button shrinks to 0.96 and the ticket arrives within 240 ms. With the keyboard nothing moves. With reduced motion the ticket only fades in.
- Only the picture showed that the battery of the drill stuck out on one side. That was put right by hand.
- Not tried: a real phone and a screen reader.
- The checker reads only `<style>` blocks. It does not resolve `var()` or see motion started by script.
- One reduced-motion query anywhere counts as covering the whole page.
- Page, checker and faulty page are about 240 lines, twice the 120 guide.

## What to type

Each line is its own message, in this order:

```text
/example-skills:frontend-design <page> from <brief>, no transitions or animations yet
/jmo-workflow:animate <page>: <elements>, say which should not move at all
/jmo-workflow:better-ui <page>, fix what you find, say which value won and why
```

Then run `node projects/26-motion-check/check.mjs <page.html>` and try the page in a browser.

## Fits when

- medium is web and the submission includes a page where people click through a change of state.
- a judging criterion is design quality or accessibility.

[All examples](../README.md)
