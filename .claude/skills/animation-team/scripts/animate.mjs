#!/usr/bin/env node
// Animation tool: serve, look at, record, export and check one code-drawn animation. Needs node 22+, ffmpeg, and any Chromium browser.
//   node animate.mjs serve <folder> [port]     play it in a browser at http://localhost:<port>/   (default 4400)
//   node animate.mjs still <folder> [seconds]  one moment       -> <folder>/out/still-<seconds>.png  (default 0)
//   node animate.mjs sheet <folder>            8 moments + frame 0 at phone width -> out/sheet.png, out/phone.png
//   node animate.mjs build <folder>            record the loop, export MP4 + GIF + PNG, run the checks, make the sheet
// <folder> holds index.html and (optional) anim.json. Page contract: see references/TECH.md.
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const [cmd, dirArg, extra] = process.argv.slice(2);
if (!['serve', 'still', 'sheet', 'build'].includes(cmd) || !dirArg) { console.error('usage: node animate.mjs serve|still|sheet|build <folder> [port|seconds]'); process.exit(2); }
const dir = path.resolve(dirArg);
if (!fs.existsSync(path.join(dir, 'index.html'))) { console.error(`no index.html in ${dir}`); process.exit(2); }
const cfgFile = path.join(dir, 'anim.json');
const cfg = { name: path.basename(dir), width: 540, height: 540, scale: 2, stillScale: 4, fps: 24, seconds: 8, loop: true, gifFps: 12, gifWidth: 540, gifFocus: null,
  ...(fs.existsSync(cfgFile) ? JSON.parse(fs.readFileSync(cfgFile, 'utf8')) : {}) };
const out = path.join(dir, 'out');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.mp4': 'video/mp4', '.gif': 'image/gif' };

function serve(port) {
  return new Promise((ok, no) => {
    const s = createServer((q, r) => {
      const f = path.join(dir, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
      if (f !== dir && !f.startsWith(dir + path.sep)) { r.writeHead(403).end(); return; }
      fs.readFile(f, (e, b) => { if (e) r.writeHead(404).end('not found'); else r.writeHead(200, { 'content-type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' }).end(b); });
    });
    s.on('error', no); s.listen(port, '127.0.0.1', () => ok(s));
  });
}

function findBrowser() {
  const hits = [process.env.CHROME_PATH];
  const cache = path.join(os.homedir(), '.cache', 'hyperframes', 'chrome');
  if (fs.existsSync(cache)) hits.push(...fs.readdirSync(cache, { recursive: true }).filter((f) => /chrome-headless-shell(\.exe)?$/.test(f)).map((f) => path.join(cache, f)).filter((f) => fs.statSync(f).isFile()).sort().reverse());
  for (const root of [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].filter(Boolean))
    for (const p of ['Google/Chrome/Application/chrome.exe', 'BraveSoftware/Brave-Browser/Application/brave.exe', 'Microsoft/Edge/Application/msedge.exe']) hits.push(path.join(root, p));
  hits.push('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser');
  const b = hits.find((f) => f && fs.existsSync(f));
  if (!b) throw new Error('no Chromium browser found: set CHROME_PATH to chrome, brave or msedge');
  return b;
}

// Opens the page in a fresh, signed-out, headless browser and hands back draw() + shot().
async function openPage(scale) {
  const server = await serve(0), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'animate-'));
  const chrome = spawn(findBrowser(), ['--headless=new', '--enable-gpu', '--ignore-gpu-blocklist', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []), '--remote-debugging-port=0',
    `--user-data-dir=${path.join(tmp, 'profile')}`, '--no-first-run', '--hide-scrollbars', '--mute-audio', `--window-size=${cfg.width},${cfg.height}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  let ws;
  const close = async () => { try { ws?.close(); } catch {} chrome.kill(); server.close(); server.closeAllConnections?.(); await sleep(400); try { fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5 }); } catch {} };
  try {
    const wsUrl = await new Promise((ok, no) => { let b = ''; const t = setTimeout(() => no(new Error('browser did not start')), 20000); chrome.stderr.on('data', (d) => { b += d; const m = b.match(/ws:\/\/\S+/); if (m) { clearTimeout(t); ok(m[0]); } }); });
    const tab = (await (await fetch(`http://127.0.0.1:${new URL(wsUrl).port}/json/list`)).json()).find((t) => t.type === 'page');
    ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
    let id = 0; const wait = new Map(), errors = [];
    ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) { const p = wait.get(m.id); wait.delete(m.id); m.error ? p.no(new Error(m.error.message)) : p.ok(m.result); } else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); };
    const send = (method, params = {}) => new Promise((ok, no) => { wait.set(++id, { ok, no }); ws.send(JSON.stringify({ id, method, params })); });
    const run = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
    await send('Page.enable'); await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: cfg.width, height: cfg.height, deviceScaleFactor: scale, mobile: false });
    await send('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/?rec=1` });
    for (let i = 0; ; i++) { // the page sets document.title = 'ready' once fonts, images and shaders are loaded
      const t = await run('document.title').catch(() => '');
      if (t === 'ready') break;
      if (errors.length || String(t).startsWith('ERR')) throw new Error(`page error: ${errors[0] || t}`);
      if (i > 300) throw new Error("the page never set document.title = 'ready' (30 s)");
      await sleep(100);
    }
    // the size and length live in the page AND in anim.json: catch it when only one was changed
    const seen = await run(`(()=>{const r=[...document.querySelectorAll('canvas')].map(c=>c.getBoundingClientRect());return {w:r.length?Math.round(Math.max(...r.map(b=>b.right))):null,h:r.length?Math.round(Math.max(...r.map(b=>b.bottom))):null,dur:typeof DUR==='number'?DUR:null}})()`);
    if (seen.w && (seen.w !== cfg.width || seen.h !== cfg.height)) throw new Error(`the page is ${seen.w} x ${seen.h} but anim.json says ${cfg.width} x ${cfg.height}: change both`);
    if (seen.dur && seen.dur !== cfg.seconds) throw new Error(`DUR is ${seen.dur} in the page but anim.json says ${cfg.seconds} seconds: change both`);
    const shot = async () => Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64');
    return { close, at: async (t) => { await run(`Promise.resolve(draw(${t})).then(()=>0)`); return shot(); } };
  } catch (e) { await close(); throw e; }
}

// All or none: if one browser does not start, close the others too.
async function openPages(scale, n) {
  const got = await Promise.allSettled(Array.from({ length: n }, () => openPage(scale))), ok = got.filter((r) => r.status === 'fulfilled').map((r) => r.value);
  if (ok.length < n) { await Promise.all(ok.map((p) => p.close())); throw got.find((r) => r.status === 'rejected').reason; }
  return ok;
}

function ff(args, input) {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', ...args], { input, maxBuffer: 1 << 30 });
  if (r.error) throw new Error(`ffmpeg: ${r.error.message}`);
  if (r.status) throw new Error(`ffmpeg: ${r.stderr}`);
  return r.stdout;
}
const file = (n) => path.join(out, n), md5 = (b) => createHash('md5').update(b).digest('hex');

async function sheet(p) {
  const pics = []; for (let i = 0; i < 8; i++) pics.push(await p.at((cfg.seconds * i) / 8));
  ff(['-f', 'image2pipe', '-c:v', 'png', '-framerate', '1', '-i', '-', '-vf', 'scale=540:-2,tile=4x2', '-frames:v', '1', file('sheet.png')], Buffer.concat(pics));
  ff(['-f', 'image2pipe', '-c:v', 'png', '-i', '-', '-vf', 'scale=380:-2:flags=lanczos', '-frames:v', '1', file('phone.png')], pics[0]);
  console.log(`look at: ${file('sheet.png')}  and  ${file('phone.png')}`);
}

async function build() {
  const N = Math.round(cfg.seconds * cfg.fps), mp4 = file(`${cfg.name}.mp4`), gif = file(`${cfg.name}.gif`), png = file(`${cfg.name}.png`), W = cfg.width * cfg.scale, H = cfg.height * cfg.scale;
  // a frame depends only on its time, so up to 4 browsers share the frames. A page that breaks that rule flickers, and the draw(0) check below names it
  const notes = [], pages = await openPages(cfg.scale, clamp(Math.floor(os.availableParallelism() / 4), 1, 4)), p = pages[0];
  try {
    const enc = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'png', '-framerate', String(cfg.fps), '-i', '-', '-vf', `scale=${W}:${H}:out_color_matrix=bt709:out_range=tv,format=yuv420p`, '-c:v', 'libx264', '-preset', 'medium', '-crf', '14',
      '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', mp4], { stdio: ['pipe', 'inherit', 'inherit'] });
    const done = new Promise((ok, no) => { enc.on('exit', (c) => (c ? no(new Error(`ffmpeg ${c}`)) : ok())); enc.on('error', no); });
    let first;
    for (let i = 0; i < N; i += pages.length) for (const b of await Promise.all(pages.slice(0, N - i).map((q, k) => q.at((i + k) / cfg.fps)))) { first ??= md5(b); if (!enc.stdin.write(b)) await new Promise((r) => enc.stdin.once('drain', r)); }
    enc.stdin.end(); await done;
    if ((await Promise.all(pages.map((q) => q.at(0)))).some((b) => md5(b) !== first)) notes.push('FAIL  draw(0) looks different the second time: something uses random numbers, the clock, or state left over from earlier frames');
    if (cfg.loop && md5(await p.at(cfg.seconds)) !== first) notes.push(`WARN  draw(${cfg.seconds}) is not pixel-identical to draw(0): check the seam`);
    await sheet(p);
  } finally { await Promise.all(pages.map((q) => q.close())); }
  const q = await openPage(cfg.stillScale); try { fs.writeFileSync(png, await q.at(0)); } finally { await q.close(); }
  // the GIF has 255 colours for the whole loop. gifFocus [x,y,w,h] (CSS px) gives a small colourful area, such as logos, its share of them
  const f = cfg.gifFocus?.map((v) => (v * cfg.gifWidth) / cfg.width), pal = 'palettegen=max_colors=255:stats_mode=full[p]';
  const focus = f ? `[a]split[a1][a2];[a2]crop=${f.map(Math.round).join(':').replace(/^(\d+):(\d+):(\d+):(\d+)$/, '$3:$4:$1:$2')},scale=${cfg.gifWidth}:-2,split=4[c1][c2][c3][c4];[a1][c1][c2][c3][c4]vstack=5,${pal}` : `[a]${pal}`;
  ff(['-i', mp4, '-filter_complex', `fps=${cfg.gifFps},scale=${cfg.gifWidth}:-2:flags=lanczos,split[a][b];${focus};[b][p]paletteuse=dither=bayer:bayer_scale=5`, '-loop', '0', gif]);
  // motion check: how much the picture changes from each frame to the next
  const w = 270, h = Math.round((270 * H) / W / 2) * 2, raw = ff(['-i', mp4, '-vf', `scale=${w}:${h}`, '-f', 'rawvideo', '-pix_fmt', 'gray', '-']), n = raw.length / (w * h), d = [];
  for (let i = 0; i < n - (cfg.loop ? 0 : 1); i++) { let s = 0; const a = i * w * h, b = ((i + 1) % n) * w * h; for (let k = 0; k < w * h; k++) s += Math.abs(raw[a + k] - raw[b + k]); d.push(s / (w * h)); }
  const med = [...d].sort((a, b) => a - b)[d.length >> 1], max = Math.max(...d), seam = d[n - 1];
  if (n !== N) notes.push(`FAIL  ${n} frames, expected ${N}`);
  // a pop or flash is a frame that changes far more than the frames AROUND it; fast but smooth motion rises and falls gradually and is fine
  const near = (i) => { const v = []; for (let k = -4; k <= 4; k++) if (k) { const j = i + k; if (cfg.loop) v.push(d[(j + d.length) % d.length]); else if (d[j] !== undefined) v.push(d[j]); } v.sort((a, b) => a - b); return v[v.length >> 1]; };
  const pops = d.map((v, i) => [v, i]).filter(([v, i]) => v > 1 && v > 3 * near(i)).sort((a, b) => b[0] - a[0]);
  if (pops.length) notes.push(`WARN  sudden jump at ${pops.slice(0, 4).map(([v, i]) => `${(i / cfg.fps).toFixed(2)} s (${v.toFixed(1)}, around it ${near(i).toFixed(1)})`).join(', ')}: step through those frames, it is probably a pop or a flash`);
  if (cfg.loop && seam > Math.max(2.5 * med, 1)) notes.push(`FAIL  the loop jumps at the seam (${seam.toFixed(2)}, usual ${med.toFixed(2)})`);
  const still = d.filter((v) => v < 0.005).length; if (still > n / 4) notes.push(`WARN  ${still} of ${n} frames do not move at all`);
  console.log(`${n} frames at ${cfg.fps} fps, ${W}x${H}. change per frame: usual ${med.toFixed(2)}, biggest ${max.toFixed(2)} at ${(d.indexOf(max) / cfg.fps).toFixed(2)} s${cfg.loop ? `, seam ${seam.toFixed(2)}` : ''}`);
  for (const x of [mp4, gif, png]) console.log(`${x}  ${(fs.statSync(x).size / 1e6).toFixed(1)} MB`);
  console.log(notes.length ? notes.join('\n') : 'PASS  scripted checks (you still have to LOOK at the pictures: references/CHECKS.md)');
  if (notes.some((x) => x.startsWith('FAIL'))) process.exitCode = 1;
}

try {
  if (cmd === 'serve') { const s = await serve(+extra || 4400); console.log(`http://localhost:${s.address().port}/   (?t=3.2 shows one moment)   Ctrl+C stops it`); }
  else {
    fs.mkdirSync(out, { recursive: true });
    if (cmd === 'build') await build();
    else { const p = await openPage(cfg.scale); try { if (cmd === 'sheet') await sheet(p); else { const f = file(`still-${extra || 0}.png`); fs.writeFileSync(f, await p.at(+(extra || 0))); console.log(f); } } finally { await p.close(); } }
  }
} catch (e) { console.error(`FAIL  ${e.message}`); process.exitCode = 1; }
