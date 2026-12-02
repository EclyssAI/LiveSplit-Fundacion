// Recording helpers: real taps and scrolls on the LIVE public demo, captured with the Chrome DevTools screencast.
// Viewport 360x560 CSS px at deviceScaleFactor 2.5 -> 900x1400 frames, composited into a 1080x1920 canvas by build.cjs.
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const BASE = "https://showsplit-demo.vercel.app";
// Every recording visit is tagged so it can be excluded from campaign analytics.
const SRC = "internal_recording";

const TAP_CSS = `
  .__tap{position:fixed;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;
    background:rgba(23,33,49,.18);border:2px solid rgba(23,33,49,.55);pointer-events:none;z-index:2147483647;
    animation:__tap .55s ease-out forwards}
  @keyframes __tap{from{transform:scale(.4);opacity:1}to{transform:scale(1.25);opacity:0}}
  .__hl{position:absolute;pointer-events:none;z-index:2147483646;border:3px solid #2f55c8;border-radius:10px;
    box-shadow:0 0 0 6px rgba(47,85,200,.16);animation:__hlin .25s ease-out}
  @keyframes __hlin{from{opacity:0;transform:scale(1.04)}to{opacity:1;transform:scale(1)}}`;

async function session(id, outDir, fn) {
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch();
  const ctx = await browser.newContext({
    viewport: { width: 360, height: 560 },
    deviceScaleFactor: 2.5,
    isMobile: true,
    hasTouch: true,
    locale: "en-US",
    timezoneId: "America/New_York",
  });
  await ctx.addInitScript((css) => {
    const add = () => {
      const s = document.createElement("style");
      s.textContent = css;
      document.head.appendChild(s);
      document.addEventListener("touchstart", (e) => {
        const t = e.touches[0];
        if (!t) return;
        const d = document.createElement("div");
        d.className = "__tap";
        d.style.left = t.clientX + "px";
        d.style.top = t.clientY + "px";
        document.body.appendChild(d);
        setTimeout(() => d.remove(), 700);
      }, { capture: true, passive: true });
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", add);
    else add();
  }, TAP_CSS);
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  const frames = [];
  let n = 0;
  cdp.on("Page.screencastFrame", async (f) => {
    const file = path.join(outDir, `f${String(n++).padStart(5, "0")}.jpg`);
    fs.writeFileSync(file, Buffer.from(f.data, "base64"));
    frames.push({ t: f.metadata.timestamp, file });
    try { await cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }); } catch {}
  });
  const cues = [];
  let t0 = null;
  const api = {
    page,
    async open(p) {
      const sep = p.includes("?") ? "&" : "?";
      await page.goto(BASE + p + sep + "src=" + SRC, { waitUntil: "networkidle" });
      await page.waitForTimeout(600);
    },
    async start() {
      await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: 900, maxHeight: 1400, everyNthFrame: 1 });
      t0 = Date.now() / 1000;
      await page.waitForTimeout(150);
    },
    cue(text, opts = {}) { cues.push({ t: Date.now() / 1000, text, ...opts }); },
    wait: (ms) => page.waitForTimeout(ms),
    async tap(loc, pause = 700) { await loc.scrollIntoViewIfNeeded(); await loc.tap(); await page.waitForTimeout(pause); },
    // Eased scroll so the element's top lands at `y` CSS px from the viewport top.
    async scrollTo(loc, y = 120, ms = 900) {
      const target = await loc.evaluate((el, y) => el.getBoundingClientRect().top + window.scrollY - y, y);
      await page.evaluate(({ target, ms }) => new Promise((res) => {
        const from = window.scrollY, to = Math.max(0, Math.min(target, document.documentElement.scrollHeight - innerHeight));
        const st = performance.now();
        const step = (now) => {
          const k = Math.min(1, (now - st) / ms), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
          window.scrollTo(0, from + (to - from) * e);
          k < 1 ? requestAnimationFrame(step) : res();
        };
        requestAnimationFrame(step);
      }), { target, ms });
      await page.waitForTimeout(150);
    },
    async highlight(loc, pad = 6) {
      await loc.evaluate((el, pad) => {
        const r = el.getBoundingClientRect();
        const d = document.createElement("div");
        d.className = "__hl";
        Object.assign(d.style, { left: r.left + scrollX - pad + "px", top: r.top + scrollY - pad + "px", width: r.width + 2 * pad + "px", height: r.height + 2 * pad + "px" });
        document.body.appendChild(d);
      }, pad);
    },
    async clearHighlights() { await page.evaluate(() => document.querySelectorAll(".__hl").forEach((e) => e.remove())); },
    async shot(name) { await page.screenshot({ path: path.join(outDir, `..`, `${id}_${name}.png`) }); },
  };
  try {
    await fn(api);
    const tEnd = Date.now() / 1000;
    await cdp.send("Page.stopScreencast");
    await page.waitForTimeout(300);
    frames.sort((a, b) => a.t - b.t);
    const start = t0;
    const lines = [];
    const kept = frames.filter((f) => f.t >= start - 0.2);
    kept.forEach((f, i) => {
      const next = i + 1 < kept.length ? kept[i + 1].t : tEnd;
      lines.push(`file '${f.file}'`, `duration ${Math.max(0.001, next - Math.max(f.t, start)).toFixed(4)}`);
    });
    if (kept.length) lines.push(`file '${kept[kept.length - 1].file}'`);
    fs.writeFileSync(path.join(outDir, "frames.txt"), lines.join("\n") + "\n");
    const meta = { id, duration: tEnd - start, cues: cues.map((c) => ({ ...c, t: Math.max(0, c.t - start) })), frames: kept.length };
    fs.writeFileSync(path.join(outDir, "meta.json"), JSON.stringify(meta, null, 2));
    return meta;
  } finally {
    await browser.close();
  }
}

module.exports = { session, BASE };
