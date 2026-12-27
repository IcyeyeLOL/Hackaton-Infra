<!-- Copied from a note. Change the note, then run: node core/events.mjs readmes -->

# 04 Hero page

![Screenshot: Hero page](preview.png)

A one file landing page for Combtalk, an invented voice log for beekeepers. The design skill pushes for a specific look, ponytail removes what the look does not need, and a guideline list catches what both miss.

**Pattern:** [Engine and brake](../README.md#eight-ways-skills-combine). **Check:** `node --test "projects/04-hero-page/*.test.mjs"` (6 tests)

## See it

Open `projects/04-hero-page/index.html` in a browser. It is one file and there is nothing to build.

## The skills and their jobs

| Step | Skill | Repo | Job in this combo |
|---|---|---|---|
| 1 | `frontend-design` | [anthropics/skills](https://github.com/anthropics/skills) | Engine: new palette, type and one memorable element |
| 2 | `ponytail` | [DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail) | Brake: cut to what a demo needs, keep one idea |
| 3 | `web-design-guidelines` | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills) | Last check against the bundled `references/command.md` |

## The handover

1. `frontend-design`, after reading the owner's taste file, replaced the honey yellow split hero with a painted hive blue page in Bricolage Grotesque and Atkinson Hyperlegible. Each spoken phrase matches its log row by colour.
2. `ponytail` cut the page from 91 lines to 50 (about 5.7 KB to 3 KB): call steps, frame graphic, second font, background gradient, preconnects and theme colour.
3. `web-design-guidelines` found missing preconnects, theme colour, `color-scheme`, hover state, skip link and touch settings, animated colours, and headings not in Title Case. All were fixed. The page ended at 58 lines.

## Where they pull against each other

- `frontend-design` asks for sentence case, the guideline list for Title Case. This time the list won, because the last step was told to fix what it found.
- `ponytail` removed the preconnects and theme colour, and the guideline pass put them back.
- Cutting to one idea also removed the explanation of how a call works.

## What the build showed

- The first skill left the old script-free approach in place: the orchestrated moment is CSS only.
- Two items were left as they are: number words in the spoken quote, which is a transcript, and font preload.
- The tests grew from 5 to 6. The new one checks that each spoken phrase has a log row of the same colour, in order. All 6 pass.
- The tests check structure and colour contrast, not how the page looks.
- The rebuild session had no browser. Opened afterwards at 1280x720 and 375x667: the font loads and nothing scrolls sideways. One fault no test had caught: the phone number broke across two lines on a phone, now fixed.
- Nobody could answer questions, so design choices were answered from the brief.

## What to type

Each line is its own message, in this order:

```text
/example-skills:frontend-design landing page for <project>, one HTML file
/ponytail:ponytail cut the page to what the demo needs
/web-design-guidelines <the page>
```

Then open the page at 1280 and at 375 wide. The tests do not look at it.

## Fits when

- The medium is web or voice and the submission asks for a public product page.
- A judging criterion rewards design or clarity of the pitch, and AI tools are allowed or encouraged.
- Prior work is none or open, so the page can be built fresh during the event.

[All examples](../README.md)
