<!-- Copied from a note. Change the note, then run: node core/events.mjs readmes -->

# 06 Pitch deck

![Screenshot: Pitch deck](preview.png)

A six slide single file deck for Combtalk, with speaker notes, a timer on T and a gate script for words and talk time. The slide skill builds, the theme skill makes a custom theme, and unslop edits the words.

**Pattern:** [Engine and brake](../README.md#eight-ways-skills-combine). **Check:** `node --test "projects/06-pitch-deck/*.test.mjs"` (5 tests)

## What it prints

```console
$ node projects/06-pitch-deck/deck-check.mjs
...
talk: 1.77 min
This is the built-in example. For your own: node deck-check.mjs deck.html [minutes]
```

Above that comes a table with the words on each slide and in its notes. Open `deck.html` in a browser to see the slides.

## The skills and their jobs

| Step | Skill | Repo | Job in this combo |
|---|---|---|---|
| 1 | `frontend-slides` | [affaan-m/ECC](https://github.com/affaan-m/ECC) | Engine: built the single file deck, with a controller class for keys, wheel and swipe |
| 2 | `theme-factory` | [anthropics/skills](https://github.com/anthropics/skills) | Theme: its "Create your Own Theme" step made Painted Hive |
| 3 | `unslop` | [jiroamato/pstack](https://github.com/jiroamato/pstack) | Brake: edited slide text and speaker notes |

## The handover

1. `frontend-slides` leaves one HTML file with theme values in `:root`. The builder also added a test that key presses during a scroll still count.
2. `theme-factory` puts Painted Hive into those variables: hive mint, smoker soot, queen-mark red and card stock, with Young Serif headlines and Atkinson Hyperlegible body text (fallbacks Georgia and Trebuchet MS).
3. `unslop` renamed "the line" to Combtalk, split long sentences and fixed a heading that said one sentence where the quote has two.
4. `deck-check.mjs` enforces 30 words a slide, 3 minutes at 140 words a minute and no filler words. It also fails a deck with no slides.

## Where they pull against each other

- `frontend-slides` offers previews and `theme-factory` asks you to choose from its showcase and review a custom theme. Neither was shown. The session that ran the builds approved the custom theme in advance, so no person has judged it yet.
- The custom theme round also replaced the preset's layout and breakpoints: three hive boxes, an inspection card and a built/not-built split, sized with `clamp()`. Name the theme world first.
- Google Fonts load by link, so offline the deck shows the fallbacks.
- The preset's base CSS puts height and hidden overflow on both `html` and `body`. The builder kept them on `html` only, expecting scroll snapping to break otherwise. That version works in a browser, the other one was not tried.

## What the build showed

- The stock theme passed every check and still looked generic in a real browser: Verdana on dark grey with cyan, body text 18 px at 1280 wide. The session that ran the builds opened it and sent it back.
- The skill's custom theme step fixed it. Body text now computes to about 31 px at 1280x720.
- The checks count words, time and required code. They do not judge looks or text size.
- 5 of 5 tests pass. The busiest slide has 28 visible words and the talk is 1.77 minutes.
- The word gate cannot catch a wrong claim such as the "one sentence" heading. The editing pass did.
- Opened in a browser after the rebuild: all six slides at 1280x720, measured at 844x390, 375x667 and 1920x1080. Nothing overflows, both fonts load, the smallest text on a phone is 17 px. Printing was not tried.
- `deck.html` and `deck-check.mjs` are 199 lines together, over the 120 aimed for.

## What to type

Each line is its own message, in this order:

```text
/ecc:frontend-slides 6 slide pitch for <project>, one HTML file
/example-skills:theme-factory pick one theme and apply it to the deck
/pstack:unslop the words on the slides and in the speaker notes
```

`node projects/06-pitch-deck/deck-check.mjs deck.html 2` counts the words and minutes of your deck, here against a limit of two minutes. Without a number the limit is three, without a file it checks the example. Then open every slide yourself: the check cannot see the look.

## Fits when

- The submission asks for a slide deck or a live pitch.
- Presentation or communication is a judging criterion and the talk has a time limit.
- The medium is any, and AI tools are allowed or encouraged.

[All examples](../README.md)
