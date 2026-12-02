// Renders the 5 educational carousels as 1080x1350 PNG slides (Instagram 4:5; also fine for LinkedIn/Facebook).
// UI images are real element screenshots of the live public demo (assets/ui, synthetic sample data).
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");
const A = path.resolve(__dirname, "../../assets");
const b64 = (f) => fs.readFileSync(path.join(A, f)).toString("base64");
const font = b64("fonts/archivo-latin-wdth-normal.woff2");
const logoInk = b64("logo.svg");
const logoInv = b64("logo-inverse.svg");
const img = (n) => `data:image/png;base64,${b64("ui/" + n + ".png")}`;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");

const CAROUSELS = {
  c1_revenue_vs_reality: [
    { cover: true, kicker: "Revenue vs. Reality", title: "You sold $5,388 this week. What did you keep?", body: "A sample week, step by step." },
    { title: "Fees and refunds come out first.", body: "Platform fees −$631.74. Refunds −$60.57. Shipping you paid −$53.91.", ui: "waterfall", crop: 0 },
    { title: "Then your consignors' share.", body: "On consigned items, most of the sale was never yours: −$2,339.94 in this sample.", ui: "waterfall", crop: 75 },
    { title: "What's left is “kept so far”.", body: "$2,136.04 here, but 25 items still have no cost. So it says Incomplete, not profit.", ui: "kept_card" },
    { title: "Unknown cost is not $0.", body: "Treat a blank cost as zero and your number looks better than it is.", ui: "unknown_cost_crop" },
    { cta: true, title: "See every step from your own weekly report.", body: "Try the live demo with sample data." },
  ],
  c2_split_percentages: [
    { cover: true, kicker: "Consignment splits", title: "3 ways to write a split. Only one is clear to both sides.", body: "Pick one, write it down, date it." },
    { title: "1. % of sale price", body: "Simple to read. You absorb platform fees out of your share." },
    { title: "2. % after platform fees", body: "Fees come out first, then the split. Fair when fees change." },
    { title: "3. % after fees and item costs", body: "Needs every item cost. A blank cost means the number isn't final yet." },
    { title: "Changing it? Date it.", body: "A new split applies from a start date. Weeks already closed keep the split they closed with.", ui: "split_form_crop" },
    { title: "Keep the history.", body: "The old version stays on record, so nobody has to remember what you agreed.", ui: "versions" },
    { cta: true, title: "Print the split on every statement.", body: "Try the live demo with sample data." },
  ],
  c3_late_refund: [
    { cover: true, kicker: "The Late Refund", title: "A refund lands after you already paid the consignor.", body: "Now what?" },
    { title: "Three common answers", body: "Deduct it from the next payout. Ask for the money back. Absorb it. Agree on one before it happens." },
    { title: "Put it on the next statement.", body: "Not hidden in a smaller total: its own line, at that sale's split.", ui: "late_refund_line" },
    { title: "Tie it to the Order ID.", body: "“Refund on order SYN-41013” answers “which card was that?” before anyone asks." },
    { title: "Don't reopen the paid week.", body: "Statement #1 stays as it was paid. The correction lives on #2.", ui: "closed_statements" },
    { cta: true, title: "Late refunds, handled on the next statement.", body: "Try the live demo with sample data." },
  ],
  c4_consignor_statement: [
    { cover: true, kicker: "Consignor statements", title: "What a weekly consignor statement should show.", body: "6 lines that prevent most arguments." },
    { title: "1. Opening balance", body: "What you still owed from last statement." },
    { title: "2. Every sale, with its Order ID", body: "So any line can be checked against the platform report." },
    { title: "3. The split rule, in words", body: "“70% of each sale, after platform fees.” Not just a number." },
    { title: "4–6. Refunds, payments, closing balance", body: "Payments you recorded, then what's still owed.", ui: "statement_summary" },
    { cta: true, title: "One report in. Every consignor statement out.", body: "Try the live demo with sample data." },
  ],
  c5_close_the_week: [
    { cover: true, kicker: "Stop the Spreadsheet", title: "Closing a consignment week without a spreadsheet.", body: "The Monday routine, in 5 steps." },
    { title: "1. Download the weekly report", body: "Whatnot posts a Weekly Orders Report for each week. It's a CSV." },
    { title: "2. Mark consigned items", body: "A short tag per consignor in the listing title or SKU, like [MR]." },
    { title: "3. See who's ready", body: "Who has a statement ready, who still needs a cost.", ui: "this_week" },
    { title: "4. Close them together", body: "Check each total, then close. Closed statements don't change.", ui: "close_dialog" },
    { title: "5. Send the file", body: "PDF or CSV per consignor. Record the payment when you pay." },
    { cta: true, title: "Try the routine on sample data.", body: "Uploading your own file is off while real-file compatibility is validated." },
  ],
};

const CSS = `
@font-face{font-family:A;src:url(data:font/woff2;base64,${font}) format("woff2");font-weight:100 900;font-stretch:62% 125%}
*{margin:0;padding:0;box-sizing:border-box}
body{width:1080px;height:1350px;font-family:A,sans-serif;-webkit-font-smoothing:antialiased;position:relative;overflow:hidden}
.light{background:#eceff3;color:#172131}.dark{background:#172131;color:#fff}
.top{position:absolute;left:80px;right:80px;top:64px;display:flex;justify-content:space-between;align-items:center;font-size:26px;font-weight:600}
.top img{height:36px}.n{opacity:.6}
.kicker{font-size:30px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#8fa9ec;margin-bottom:28px}
h1{font-weight:780;font-stretch:108%;letter-spacing:-.01em;line-height:1.07}
.body{line-height:1.32;font-weight:500}
.wrap{position:absolute;left:80px;right:80px;top:170px}
.cover .wrap{top:330px} .cover h1{font-size:92px}.cover .body{font-size:42px;margin-top:40px;color:#b9c7e6}
.plain .wrap{top:380px} .plain h1{font-size:80px}.plain .body{font-size:44px;margin-top:40px;color:#4a5568}
.shot h1{font-size:62px}.shot .body{font-size:36px;margin-top:22px;color:#4a5568}
.card{position:absolute;left:80px;right:80px;bottom:120px;top:var(--t);background:#fff;border:2px solid #d4dae2;border-radius:24px;overflow:hidden;display:flex;align-items:flex-start;justify-content:center;padding:28px}
.card img{max-width:100%;max-height:100%;object-fit:contain;object-position:top}
.cta .wrap{top:360px;text-align:center}.cta h1{font-size:80px}.cta .btn{display:inline-block;margin-top:70px;background:#fff;color:#172131;font-size:52px;font-weight:780;padding:30px 56px;border-radius:20px}
.cta .url{margin-top:30px;font-size:38px;color:#b9c7e6}.cta .body{font-size:34px;margin-top:40px;color:#b9c7e6}
.foot{position:absolute;left:80px;right:80px;bottom:44px;font-size:22px;line-height:1.35;opacity:.65}
.swipe{position:absolute;right:80px;bottom:120px;font-size:30px;font-weight:650;color:#8fa9ec}`;

function slideHtml(s, i, n) {
  const dark = s.cover || s.cta;
  const cls = s.cover ? "cover dark" : s.cta ? "cta dark" : s.ui ? "shot light" : "plain light";
  const logo = dark ? logoInv : logoInk;
  let inner = "";
  if (s.cta) {
    inner = `<div class="wrap"><h1>${esc(s.title)}</h1><div class="btn">Try the live demo</div><div class="url">showsplit-demo.vercel.app</div><div class="body">${esc(s.body)}</div></div>`;
  } else {
    inner = `<div class="wrap">${s.kicker ? `<div class="kicker">${esc(s.kicker)}</div>` : ""}<h1>${esc(s.title)}</h1><div class="body">${esc(s.body)}</div></div>`;
    if (s.ui) {
      const style = s.crop !== undefined ? `style="object-fit:cover;width:100%;height:100%;object-position:50% ${s.crop}%"` : "";
      inner += `<div class="card" style="--t:${s.title.length > 34 ? 520 : 440}px"><img src="${img(s.ui)}" ${style}></div>`;
    }
  }
  const foot = "Sample data from the ShowSplit demo. Independent tool, not affiliated with Whatnot, Inc. Not accounting or tax advice.";
  return `<!doctype html><html><head><style>${CSS}</style></head><body class="${cls}">
    <div class="top"><img src="data:image/svg+xml;base64,${logo}"><span class="n">${i + 1}/${n}</span></div>
    ${inner}${s.cover ? '<div class="swipe">Swipe →</div>' : ""}<div class="foot">${foot}</div></body></html>`;
}

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1350 } });
  for (const [id, slides] of Object.entries(CAROUSELS)) {
    const dir = path.resolve(__dirname, "..", id);
    fs.mkdirSync(dir, { recursive: true });
    for (let i = 0; i < slides.length; i++) {
      await p.setContent(slideHtml(slides[i], i, slides.length), { waitUntil: "load" });
      await p.evaluate(() => document.fonts.ready);
      // Fit long titles: shrink until the text block clears the screenshot card.
      await p.evaluate(() => {
        const h = document.querySelector("h1"), card = document.querySelector(".card"), wrap = document.querySelector(".wrap");
        if (!card || !h) return;
        let s = parseFloat(getComputedStyle(h).fontSize);
        while (wrap.getBoundingClientRect().bottom > card.getBoundingClientRect().top - 24 && s > 40) { s -= 2; h.style.fontSize = s + "px"; }
      });
      await p.screenshot({ path: path.join(dir, `slide_${String(i + 1).padStart(2, "0")}.png`) });
    }
    fs.writeFileSync(path.join(dir, "slides.json"), JSON.stringify(slides.map(({ ui, crop, ...t }) => ({ ...t, ui: ui || null })), null, 2));
    console.log(id, slides.length);
  }
  await b.close();
})();
