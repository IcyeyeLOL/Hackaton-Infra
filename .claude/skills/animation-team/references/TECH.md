# How it is built

## Page contract (the script depends on it)
1. `draw(seconds)` is global and paints that moment completely, in any order, any number of times.
2. No `Math.random()`, no clock, no memory of earlier frames. Random positions come from the seeded generator, once, at load.
3. `draw(DUR)` equals `draw(0)`: idle motion uses a whole number of cycles per loop (`cyc(t, n, phase)`), stories return to where they began.
4. When fonts, images and shaders are ready: draw once, then `document.title = 'ready'`. On trouble: `'ERR ...'`.
5. `?rec=1` does not play by itself. `?t=3.2` shows one moment. Neither: it plays.
6. All files sit inside the animation's folder, with relative paths. Avoid web fonts: the recording then depends on the network.

## anim.json
`width`, `height` in CSS px. `scale` 2 doubles them in the video. `stillScale` 4 for the PNG. `fps`, `seconds`, `loop`. `gifFps`, `gifWidth`, `gifFocus`.

| Use | width x height, scale 2 | gifWidth |
|---|---|---|
| square post | 540 x 540 | 540 |
| vertical video | 540 x 960 | 540 |
| pitch deck, demo video, website hero | 960 x 540 | 720 |

Size and length also stand at the top of `index.html` (`W`, `H`, `DUR`). Change both places; the tool stops if they differ.

For a one-way animation (a title that builds and stays) set `"loop": false`.
Inside a website, use the page itself in place of the video: it is smaller and sharper. The starter already shrinks to fit and shows a still picture to people who prefer reduced motion.
```html
<iframe src="/hero/index.html" title="What the animation shows" style="width:100%;aspect-ratio:960/540;border:0"></iframe>
```
Remove `max-width` in the page if it must fill a wider space.

## Canvas 2D or WebGL
- 2D canvas: line work, flat shapes, type. Start here.
- WebGL2 (raw, no library): real light, bent paper, metal, thousands of moving lines. Create it with `preserveDrawingBuffer: true` and call `gl.finish()` at the end of `draw`, or frames can come out empty. Put static words on a second 2D canvas on top. `examples/torn-note` does all of this.

## Traps we hit
- **Text that drifts jitters**, because it snaps to whole pixels. Draw it once to its own canvas and stamp or move that.
- **SVG logos drawn small can get fat** when they use `vector-effect="non-scaling-stroke"`. Render once at natural size to a transparent PNG and draw that. SVGs with live text change font per computer: same cure.
- **GIFs have 255 colours for the whole loop**, so small colourful areas shift. Set `gifFocus` to `[x, y, width, height]` around them. It gets close, not exact: prefer the MP4 wherever it is accepted.
- **Wheels, belts and repeating marks can look like they run backwards.** Per GIF frame (12 a second) they must move less than half the gap between two marks. Fewer marks, or slower.
- **Turning parts jump at the loop point** unless they make a whole number of turns, or move a whole number of gaps, per loop. A small wheel is too small for the script to notice: step through the last and first frames.
- **Start the loop inside a rest.** If something is still moving at frame 0, the seam check can fail even though `draw(DUR)` equals `draw(0)`.
- **Give a rest one slow movement** (a scan line, a pulsing lamp), or it looks frozen and the script warns about it.
- **System fonts differ per computer.** Record on one machine, or put the font file (with a licence that allows it) in the folder.
- **Browser not found:** set `CHROME_PATH` to chrome, brave or msedge.
- **WebGL very slow:** the browser is not using the graphics card. The script already asks for it.
