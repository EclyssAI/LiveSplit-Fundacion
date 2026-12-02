// Usage: node build.cjs <id|all> [--work <dir>] [--no-record]
// 1) records the flow on the live demo (lib.cjs), 2) renders caption/frame layers and the end card from HTML with the
// product's own font (Archivo, OFL), 3) composites 1080x1920 30 fps H.264 + silent AAC with FFmpeg, 4) writes a
// contact sheet for QA. Outputs go to marketing/videos/.
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { chromium } = require("playwright");
const { session } = require("./lib.cjs");
const flows = require("./flows.cjs");

const ROOT = path.resolve(__dirname, "..");
const ASSETS = path.resolve(ROOT, "..", "assets");
const args = process.argv.slice(2);
const which = args[0] || "all";
const work = args.includes("--work") ? args[args.indexOf("--work") + 1] : path.join(require("os").tmpdir(), "showsplit-video-work");
const noRecord = args.includes("--no-record");
const END_CARD_S = 2.8;

const font = fs.readFileSync(path.join(ASSETS, "fonts", "archivo-latin-wdth-normal.woff2")).toString("base64");
const logo = fs.readFileSync(path.join(ASSETS, "logo-inverse.svg")).toString("base64");
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");

const BASE_CSS = `
@font-face{font-family:A;src:url(data:font/woff2;base64,${font}) format("woff2");font-weight:100 900;font-stretch:62% 125%}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1080px;height:1920px;background:transparent;font-family:A,sans-serif;color:#fff;-webkit-font-smoothing:antialiased}`;

function layerHtml(cue) {
  return `<!doctype html><html><head><style>${BASE_CSS}
  .hole{position:absolute;left:90px;top:480px;width:900px;height:1400px;border-radius:36px;box-shadow:0 0 0 2400px #172131;outline:2px solid rgba(255,255,255,.14);outline-offset:0}
  .top{position:absolute;left:90px;right:90px;top:150px;display:flex;justify-content:space-between;align-items:center}
  .tag{font-size:26px;font-weight:650;letter-spacing:.06em;text-transform:uppercase;color:#c9d3e3;border:2px solid rgba(201,211,227,.45);border-radius:999px;padding:8px 20px}
  .logo{height:38px}
  .cap{position:absolute;left:90px;width:900px;top:228px;height:236px;display:flex;flex-direction:column;justify-content:center}
  h1{font-size:74px;line-height:1.06;font-weight:780;font-stretch:108%;letter-spacing:-.01em}
  p{margin-top:14px;font-size:38px;line-height:1.2;font-weight:500;color:#b9c7e6}
  </style></head><body><div class="hole"></div>
  <div class="top"><span class="tag">Sample data · live demo</span><img class="logo" src="data:image/svg+xml;base64,${logo}"></div>
  <div class="cap"><h1>${esc(cue.text)}</h1>${cue.sub ? `<p>${esc(cue.sub)}</p>` : ""}</div>
  <script>const h=document.querySelector('h1'),c=document.querySelector('.cap');let s=74;while(c.scrollHeight>236&&s>48){s-=2;h.style.fontSize=s+'px'}</script>
  </body></html>`;
}

const END_HTML = `<!doctype html><html><head><style>${BASE_CSS}
  body{background:#172131;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
  img{width:560px;margin-bottom:110px}
  .cta{display:inline-block;background:#fff;color:#172131;font-size:66px;font-weight:780;font-stretch:108%;padding:34px 64px;border-radius:22px}
  .url{margin-top:44px;font-size:44px;font-weight:600;color:#b9c7e6}
  .what{margin-top:90px;font-size:38px;line-height:1.3;color:#fff;max-width:840px}
  .fine{position:absolute;bottom:170px;left:90px;right:90px;font-size:28px;line-height:1.45;color:#9aa8c0}
  </style></head><body>
  <img src="data:image/svg+xml;base64,${logo}">
  <div class="cta">Try the live demo</div>
  <div class="url">showsplit-demo.vercel.app</div>
  <div class="what">Weekly consignor statements<br>from your Whatnot report.</div>
  <div class="fine">Demo uses sample data. Planned $9.99/month, nothing charged now.<br>Independent tool. Not affiliated with Whatnot, Inc.</div>
  </body></html>`;

async function renderLayers(dir, cues) {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  const files = [];
  for (let i = 0; i < cues.length; i++) {
    await p.setContent(layerHtml(cues[i]), { waitUntil: "load" });
    await p.evaluate(() => document.fonts.ready);
    const f = path.join(dir, `cue${i}.png`);
    await p.screenshot({ path: f, omitBackground: true });
    files.push(f);
  }
  await p.setContent(END_HTML, { waitUntil: "load" });
  await p.evaluate(() => document.fonts.ready);
  const end = path.join(dir, "endcard.png");
  await p.screenshot({ path: end });
  await b.close();
  return { files, end };
}

async function build(id) {
  const flow = flows[id];
  const dir = path.join(work, id);
  const framesDir = path.join(dir, "frames");
  let meta;
  if (noRecord && fs.existsSync(path.join(framesDir, "meta.json"))) meta = JSON.parse(fs.readFileSync(path.join(framesDir, "meta.json")));
  else {
    fs.rmSync(dir, { recursive: true, force: true });
    meta = await session(id, framesDir, (a) => flow.run(a));
  }
  const cues = meta.cues;
  cues[0].t = 0;
  const { files, end } = await renderLayers(dir, cues);
  const ui = meta.duration;
  const total = ui + END_CARD_S;
  const out = path.join(ROOT, `${id}.mp4`);
  const T = total.toFixed(3);
  // One looped input per caption layer, each overlaid only during its own window (robust vs. concat reinit).
  const layers = cues.map((c, i) => ({ file: files[i], a: c.t, b: i + 1 < cues.length ? cues[i + 1].t : ui }));
  layers.push({ file: end, a: ui, b: total + 1 });
  const inputs = [];
  layers.forEach((l) => inputs.push("-loop", "1", "-framerate", "30", "-t", T, "-i", l.file));
  let fc = `[0:v]fps=30,scale=900:1400:flags=lanczos,setsar=1,tpad=stop_mode=clone:stop_duration=6[ui];` +
    `color=c=0x172131:s=1080x1920:r=30:d=${T}[bg];[bg][ui]overlay=90:480:eof_action=repeat[s0];`;
  layers.forEach((l, i) => {
    fc += `[${i + 2}:v]format=rgba[l${i}];[s${i}][l${i}]overlay=0:0:enable='between(t,${l.a.toFixed(3)},${(l.b - 0.0001).toFixed(4)})'[s${i + 1}];`;
  });
  fc += `[s${layers.length}]format=yuv420p,trim=duration=${T},setpts=PTS-STARTPTS[v]`;
  execFileSync("ffmpeg", [
    "-y", "-loglevel", "error",
    "-f", "concat", "-safe", "0", "-i", path.join(framesDir, "frames.txt"),
    "-f", "lavfi", "-t", T, "-i", "anullsrc=r=48000:cl=stereo",
    ...inputs,
    "-filter_complex", fc,
    "-map", "[v]", "-map", "1:a", "-t", T,
    "-c:v", "libx264", "-profile:v", "high", "-preset", "slow", "-crf", "19", "-r", "30", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", out,
  ]);
  // QA: contact sheet (one frame per second) + cover frame at 1.0 s.
  const qa = path.join(ROOT, "qa");
  fs.mkdirSync(qa, { recursive: true });
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", out, "-vf", "fps=1,scale=270:-1,tile=8x4:padding=6:color=white", "-frames:v", "1", path.join(qa, `${id}_contact.jpg`)]);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-ss", "1.0", "-i", out, "-frames:v", "1", "-q:v", "2", path.join(ROOT, `${id}_cover.jpg`)]);
  const probe = execFileSync("ffprobe", ["-v", "error", "-show_entries", "stream=codec_name,width,height,r_frame_rate:format=duration,size", "-of", "json", out]).toString();
  const info = { id, title: flow.title, duration_s: +total.toFixed(2), frames_captured: meta.frames, cues: cues.map((c) => ({ t: +c.t.toFixed(2), text: c.text, sub: c.sub || null })), probe: JSON.parse(probe) };
  fs.writeFileSync(path.join(qa, `${id}.json`), JSON.stringify(info, null, 2));
  console.log(`${id}: ${info.duration_s}s, ${meta.frames} frames, ${(info.probe.format.size / 1e6).toFixed(1)} MB`);
}

(async () => {
  const ids = which === "all" ? Object.keys(flows) : which.split(",");
  for (const id of ids) {
    try { await build(id); } catch (e) { console.error(`${id} FAILED:`, e.message.split("\n")[0]); process.exitCode = 1; }
  }
})();
