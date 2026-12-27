# The team

They are ordinary subagents. There is no special model or hidden tool: the quality comes from a clear brief, giving each designer a different territory, making them look at their own pictures, and a reviewer who did not build it.

| Role | Does | Writes to |
|---|---|---|
| Lead (you) | talks to the person, writes the brief, picks or presents ideas, checks everything handed back, delivers | the project |
| Researcher (only for real brands) | hex values and logo files from the owner's own site, with source and how sure | `brands/` |
| Designer x 3 or 4 (size L) | builds ONE idea in ONE territory as a working page | its own folder |
| Finisher | takes the picked idea, fixes order, spacing, logos, contrast | `final/` |
| Fresh reviewer | finds what is wrong; changes nothing | a scratch folder |

How to run it:
- Send independent people in one message so they work at the same time. One folder each, so nobody overwrites anybody.
- Subagents can't ask the person anything. Settle their questions first and put the answers in the brief.
- Put limits in every brief: no spending, logins, accounts, posting or commits. No downloads except the ones named.
- What comes back is a claim, not proof. Open the picture yourself. It is never the person's approval.
- Keep a short log in the project: what the person said (quoted), what was picked, what is still unconfirmed.

## Designer brief (copy, fill in)

> You are one of N designers, each pitching a different idea for the same animation. Your territory: **<e.g. one real-looking object / a tiny world / engraving and print / a machine>**. The others have <their territories>: stay out of those.
> Read `<project>/BRIEF.md`, then `<skill>/references/CRAFT.md` and `TECH.md`. Look at `<skill>/examples/` for the level to reach, not for layout, colours or idea.
> Before code, write three ideas in one sentence each and pick the one a stranger gets in two seconds. Copy `<skill>/starter/` to `<your folder>` and build it there. Write nowhere else.
> Run `animate.mjs sheet` and look at the pictures at least twice, and fix what you see. Finish with `animate.mjs build`.
> No spending, logins, posting, commits, image generation or downloads.
> Report: the idea in one sentence, the check result copied exactly, the weakest thing about it.

Territories that gave four truly different answers to one brief: printed money come alive, a co-op game, one real 3D object, a journey. See `examples/four-ideas-one-brief.jpg`.

## Reviewer brief (copy, fill in)

> You built none of this. Read-only: change no project file, spend nothing, no logins or posting.
> Read `<project>/BRIEF.md`, then judge `<folder>/out/`. Extract real pictures with ffmpeg into `<scratch folder>` and look at them.
> 1. Every word letter by letter against the brief. Anything untrue or added? Right logo, unaltered, sharp?
> 2. At 380 px wide: does a stranger get it in two seconds, at every moment of the loop, not only the first?
> 3. Order of reading, alignment, even gaps, anything crowded, repeated, clipped or touching.
> 4. Motion, frame by frame around each change: pops, flashes, jitter, parts passing through each other, wheels turning backwards. Last frame into first.
> 5. The GIF on its own: logo colours, banding, small text.
> 6. Is it a new idea, or an old one relabelled?
> At most 6 findings: where or when, what is wrong, exact fix, MUST FIX or OPTIONAL. Then PASS or FAIL. If something is fine, don't invent a problem.
