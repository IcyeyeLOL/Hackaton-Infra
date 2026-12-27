<!-- Copied from a note. Change the note, then run: node core/events.mjs readmes -->

# 17 Palette arena

![Screenshot: Palette arena](preview.png)

Five palettes compete. A script computes three WCAG contrast pairs, drops any under 4.5 to 1 and writes `board.html` with the survivors on the same small screen. You choose only between options that can be read.

**Pattern:** [Parallel lanes](../README.md#eight-ways-skills-combine). **Check:** `node --test "projects/17-palette-arena/*.test.mjs"` (5 tests)

## What it prints

```text
$ node projects/17-palette-arena/arena.mjs
A Smoker at Dusk: pass
B Frost Check: FAIL muted text on background 2.87
C Phosphor Ledger: pass
D Clover Poster: FAIL button text on accent 3.07
E Wax Paper: pass
```

It also writes `board.html` again, with the three that pass.

## The skills and their jobs

| Step | Skill | Repo | Job in this combo |
|---|---|---|---|
| 1 | `design-shotgun` | [garrytan/gstack](https://github.com/garrytan/gstack) | Five distinct moods as data, on a hive log sample |
| 2 | `theme-factory` | [anthropics/skills](https://github.com/anthropics/skills) | A heading and body font pair per palette, as custom themes |
| 3 | `web-design-guidelines` | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills) | Review `board.html`, with fixes made in the generator |

## The handover

1. `design-shotgun` asks for concepts that differ in font and colour. They went into `palettes.json` with a mood each. All five were kept and Wax Paper was chosen, by the agent, since nobody could answer.
2. `theme-factory` offers to make a custom theme when the presets do not fit. Each palette got two fonts with fallbacks, and the sample names the pair.
3. `web-design-guidelines` reads its bundled rules and the generated page. Its findings were fixed in `arena.mjs` (and names in `palettes.json`), then the board was rebuilt.

Against the first version: all five palettes are new and written for this screen, not borrowed from theme files or the hero page. Each has two fonts instead of one, the sample is a log screen, and tests went from 3 to 5.

## Where they pull against each other

- `design-shotgun` wants variants to differ in layout too, and its live mode puts them behind a switcher. The brief wants one shared sample side by side, so layout is fixed.
- `design-shotgun` says not to pick for the owner and `theme-factory` waits for a confirmed choice. With nobody to ask, the agent chose.
- The Vercel list wants Title Case headings and buttons. This time it was followed, so the board no longer matches a sentence case page.

## What the build showed

- 3 of 5 survive: Smoker at Dusk, Phosphor Ledger and Wax Paper. Their lowest ratio is 5.89 (Wax Paper, muted text).
- Frost Check is dropped for muted text at 2.87. Clover Poster is dropped for button text at 3.07.
- The review led to a skip link, font preconnect, an empty state, long-text wrapping, `translate="no"` on font names and number formatting through `Intl`. It also turned up a missing space in the dropped list.
- Blind spot: the script checks text pairs only, not button edges or focus rings.
- Not run: image mockups and the comparison board (no key), the gstack start script, telemetry, taste memory and saved approval (they write outside the project), and the theme showcase (nobody to pick).
- The rebuild session had no browser. Opened afterwards at 1280x720: all fonts load, the three survivors stand side by side and the dropped ones are listed below.

## What to type

Each line is its own message, in this order:

```text
/gstack-design-shotgun <N> palettes for <screen>, clearly different moods
/example-skills:theme-factory a font pair for each palette that survives
/web-design-guidelines <the comparison board>
```

`node projects/17-palette-arena/arena.mjs` drops what fails contrast and rebuilds `board.html`.

## Fits when

- Medium is web, and design or usability is a judging criterion.
- prior_work is none or generic, so the visual direction is still open and has to be picked quickly.

[All examples](../README.md)
