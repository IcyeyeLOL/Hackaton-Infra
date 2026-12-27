# Checks

## The script does these (`animate.mjs build`)
- right number of frames, and page size and length equal to anim.json
- `draw(0)` is identical after the whole loop has been drawn: catches randomness, clocks and leftover state
- `draw(end)` matches `draw(0)`, and the last frame flows into the first
- no frame changes far more than the frames around it: catches pops and flashes. Fast but smooth motion does not trigger it
- not mostly frozen

FAIL: fix it. WARN: go and look at that second. A PASS means the file is sound, **not** that it looks good, reads well or is true.

## Only eyes can do these
Open `out/phone.png`, `out/sheet.png`, the full-size still, and the GIF.
1. `phone.png`: two seconds, then look away. What did it say?
2. Each of the 8 moments: still readable, still means the same thing?
3. Letter by letter against the brief. Each number against its source.
4. Zoom into the smallest text and every logo.
5. Edges: nothing clipped, nothing touching.
6. Step through every frame of each change: `ffmpeg -ss 2.4 -t 1 -i out/x.mp4 -vf "scale=360:-2,tile=6x4" -frames:v 1 step.png`. That sheet holds 24 frames, so exactly 1 s at 24 fps: run it once per second, or put `fps=12,` before `scale` for 2 s
7. Then the fresh reviewer (`TEAM.md`).
