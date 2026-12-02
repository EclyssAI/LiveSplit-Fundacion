// Captures real UI pieces of the LIVE public demo (synthetic sample data) at 3x, plus the boxes of key sub-elements
// (in screenshot pixels) so motion highlights land exactly on real numbers. Output: public/ui/*.png + boxes.json.
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const OUT = path.resolve(__dirname, "../public/ui");
const U = "https://showsplit-demo.vercel.app";
const SRC = "src=internal_recording";
const DPR = 3;
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 380, height: 800 }, deviceScaleFactor: DPR, isMobile: true, hasTouch: true, locale: "en-US" });
  const p = await ctx.newPage();
  const boxes = {};
  const hideChrome = () => p.evaluate(() => document.querySelectorAll("body *").forEach((e) => {
    const pos = getComputedStyle(e).position;
    if ((pos === "fixed" || pos === "sticky") && !e.closest("[role=dialog]") && !e.querySelector("[role=dialog]")) e.style.visibility = "hidden";
  }));
  const up = (loc, n) => loc.locator("xpath=" + Array(n).fill("..").join("/"));
  async function cap(name, container, subs = {}, hide = true) {
    await container.scrollIntoViewIfNeeded();
    if (hide) await hideChrome();
    await p.waitForTimeout(300);
    const cb = await container.boundingBox();
    await container.screenshot({ path: path.join(OUT, name + ".png") });
    const rec = { w: Math.round(cb.width * DPR), h: Math.round(cb.height * DPR), parts: {} };
    for (const [k, loc] of Object.entries(subs)) {
      const bb = await loc.boundingBox();
      if (bb) rec.parts[k] = [bb.x - cb.x, bb.y - cb.y, bb.width, bb.height].map((v) => Math.round(v * DPR));
    }
    boxes[name] = rec;
    console.log(name, rec.w, rec.h, Object.keys(rec.parts).join(","));
  }
  const vis = (l) => l.filter({ visible: true }).first();

  await p.goto(`${U}/app?demo=1&${SRC}`, { waitUntil: "networkidle" });
  const wf = p.locator("table").filter({ hasText: "You kept" }).first();
  await cap("waterfall", wf, {
    sold: wf.locator("tr", { hasText: "Sold" }).first(), fees: wf.locator("tr", { hasText: "Platform fees" }).first(),
    refunds: wf.locator("tr", { hasText: "Refunds" }).first(), consignors: wf.locator("tr", { hasText: "Consignors" }).first(),
    kept: wf.locator("tr", { hasText: "You kept" }).first(),
  });
  const kc = up(p.getByText("Fees from file", { exact: true }).first(), 3);
  await cap("kept_card", kc, { amount: kc.getByText("$2,136.04").first(), incomplete: kc.getByText(/Incomplete/).first(), fees: kc.getByText("Fees from file", { exact: true }).first(), ties: p.getByTestId("reconciliation-badge") });
  const tw = up(p.getByText("This week", { exact: true }).first(), 2);
  await cap("this_week", tw, { ready: tw.getByText(/2 statements ready/).first(), button: p.getByRole("button", { name: /Close all ready statements/ }) });
  await p.goto(`${U}/app?demo=1&${SRC}`, { waitUntil: "networkidle" }); await p.waitForTimeout(500);
  await p.getByRole("button", { name: /Close all ready statements/ }).tap(); await p.waitForTimeout(700);
  const dlg = p.getByRole("dialog");
  await cap("close_dialog", dlg, { list: dlg.getByText("Marcus R. (sample), #2").first(), confirm: dlg.getByRole("button", { name: /Close 2 statements/ }) }, false);

  await p.goto(`${U}/app?demo=1&open=marcus&${SRC}`, { waitUntil: "networkidle" }); await p.waitForTimeout(700);
  const refundText = vis(p.getByText(/Refund on order SYN-41013/));
  const rl = up(refundText, 1);
  await cap("late_refund_line", rl, { amount: rl.getByText(/39\.28/).first(), order: refundText });
  const sum = up(vis(p.getByText("Closing balance", { exact: true })), 2);
  await cap("statement_summary", sum, { opening: sum.getByText(/Opening balance/).first(), payment: sum.getByText(/Payment Nov 16/).first(), closing: vis(p.getByText("Closing balance", { exact: true })), closingAmt: sum.getByText(/1,209\.81/).last() });
  const cs = up(p.getByText("Closed statements", { exact: true }).first(), 2);
  await cap("closed_statements", cs, { paid: vis(cs.getByText("Paid", { exact: true })), closing: vis(cs.getByText(/842\.73/)), title: cs.getByText("Statement #1", { exact: true }).first() });

  // --- Extra pieces (segment videos) ---
  await p.goto(`${U}/app?demo=1&${SRC}`, { waitUntil: "networkidle" }); await p.waitForTimeout(600);
  const bs = up(p.getByText("By show", { exact: true }).first(), 2);
  await cap("by_show", bs, { pokemon: bs.locator("tr", { hasText: /Pokemon/ }).first(), breaks: bs.locator("tr", { hasText: /Sunday Night/ }).first(), vintage: bs.locator("tr", { hasText: /Vintage/ }).first() });
  await p.goto(`${U}/app/consignors?${SRC}`, { waitUntil: "networkidle" }); await p.waitForTimeout(600);
  const rows = p.getByTestId("consignor-row");
  const marcus = rows.filter({ hasText: "Marcus R. (sample)" }).first();
  const tasha = rows.filter({ hasText: "Tasha K. (sample)" }).first();
  await cap("consignor_marcus", marcus, { owed: marcus.getByTestId("consignor-owed"), split: marcus.getByTestId("split-readonly") });
  await cap("consignor_tasha", tasha, { owed: tasha.getByTestId("consignor-owed"), split: tasha.getByTestId("split-readonly") });
  await p.goto(`${U}/app/sales?${SRC}`, { waitUntil: "networkidle" }); await p.waitForTimeout(600);
  const sales = p.locator("main").first();
  await cap("sales_top", up(p.getByText(/Charizard|Paldean|Surging/).filter({ visible: true }).first(), 3), {});
  fs.writeFileSync(path.join(OUT, "boxes.json"), JSON.stringify(boxes, null, 2));
  await b.close();
})();
