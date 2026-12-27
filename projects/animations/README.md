# Two animations

Both are drawn by code: one HTML page each, no video tool and no picture generator. An AI agent made them with the skill [`animation-team`](../../.claude/skills/animation-team/SKILL.md).

| | What it shows | Files |
|---|---|---|
| <img src="new-card/out/new-card.gif" width="360" alt="A loom reads one punched card after another and weaves the picture on each card into the cloth"> | **New hackathon. Same setup.** Looms were the first machines that read punched cards. A new card goes in, new cloth comes out, and the loom stays the same | [brief](new-card/BRIEF.md), [page](new-card/index.html) |
| <img src="key-scan/out/key-scan.gif" width="360" alt="A suitcase in an airport scanner has a key inside, and the gate stays shut until the key is out"> | **Finds the key before you push.** What [example 20](../20-secret-gate) does with a repository | [brief](key-scan/BRIEF.md), [page](key-scan/index.html) |

## See one play, or make the video

```bash
node .claude/skills/animation-team/scripts/animate.mjs serve projects/animations/new-card
node .claude/skills/animation-team/scripts/animate.mjs build projects/animations/new-card
```

`serve` plays it in your browser. `build` records the GIF, a video and a still picture into `out/`, and needs ffmpeg and a Chromium browser. Only the GIFs are in the repository, the videos are too big for it. Record on Windows: the pages use fonts that come with it.
