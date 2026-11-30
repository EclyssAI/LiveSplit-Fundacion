// Generates SYNTHETIC fixtures. No real seller, buyer or order data is used.
// Header names follow the Whatnot "Seller Weekly Orders Report" column list reported publicly
// (USER_REPORT, see docs/research/whatnot-platform-facts.md W-13). All values are invented.
// Run: node scripts/make-fixtures.mjs
import { writeFileSync, mkdirSync } from "node:fs";

let seed = 20261130;
const rand = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
const pick = (a) => a[Math.floor(rand() * a.length)];
const c2 = (cents) => (cents / 100).toFixed(2);
const pct = (cents, bps) => Math.round((cents * bps) / 10000);

const HEADERS = ["REPORT_START_DATE", "WEEK_NUMBER", "ORDER_PLACED_AT_UTC", "TRANSACTION_COMPLETED_AT_UTC", "SELLER_ID", "TRANSACTION_TYPE", "TRANSACTION_MESSAGE", "ORDER_ID", "LISTING_TITLE", "LISTING_DESCRIPTION", "PRODUCT_CATEGORY", "BUY_FORMAT", "SALE_TYPE", "QUANTITY_SOLD", "SKU", "COST_OF_GOODS", "LIVESTREAM_ID", "LIVESTREAM_TITLE", "BUYER_NAME", "BUYER_STATE", "BUYER_COUNTRY", "SHIPMENT_ID", "TRANSACTION_CURRENCY", "TRANSACTION_AMOUNT", "BUYER_PAID", "ORIGINAL_ITEM_PRICE", "COUPON_COST", "POST_COUPON_PRICE", "SHIPPING_FEE", "COMMISSION_FEE", "PAYMENT_PROCESSING_FEE", "TAX_ON_COMMISSION_FEE", "TAX_ON_PAYMENT_PROCESSING_FEE", "LEDGER_TRANSACTION_ID"];

const csvCell = (v) => {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const toCsv = (headers, rows) => [headers.join(","), ...rows.map((r) => headers.map((h) => csvCell(r[h])).join(","))].join("\n") + "\n";

const OWN = [
  ["2023 Prizm Victor Wembanyama Base RC", 2400, 900], ["Pokemon 151 Booster Bundle", 4200, 2900],
  ["Surging Sparks ETB sealed", 6500, 4400], ["2024 Topps Chrome Hobby Pack", 1900, 1200],
  ["Charizard ex 199/165 SIR", 15500, null], ["Mystery slab pull - PSA 9", 3000, 1800],
  ["Paldean Fates booster pack", 700, 450], ["2022 Select Brock Purdy RC Silver", 5200, null],
  ["Lot of 25 Pokemon holos", 2600, 1100], ["Topps Series 2 blaster", 2900, 2100],
];
const CONSIGNED = [
  ["1986 Fleer Michael Jordan reprint lot [MR]", 4800], ["PSA 10 Umbreon VMAX Alt Art [MR]", 52000],
  ["BGS 9.5 Luka Doncic Prizm RC [MR]", 21000], ["Vintage Base Set Blastoise [TK]", 18500],
  ["Japanese Eevee Heroes pack [TK]", 3600], ["Shohei Ohtani Topps Now [TK]", 2200],
];
const STATES = ["CA", "TX", "FL", "NY", "OH", "WA", "GA", "AZ", "NC", "PA"];

function week({ start, weekNo, shows, idStart, extraRows = [] }) {
  const rows = [];
  let oid = idStart;
  let ship = 9000 + idStart;
  let led = 70000 + idStart * 3;
  for (const show of shows) {
    for (let i = 0; i < show.items; i++) {
      oid++;
      const consigned = rand() < 0.35;
      const giveaway = !consigned && rand() < 0.08;
      let title;
      let base;
      let cogs = null;
      if (giveaway) {
        title = "Giveaway - Pokemon pack (buyer appreciation)";
        base = 0;
        cogs = 450;
      } else if (consigned) {
        [title, base] = pick(CONSIGNED);
      } else {
        [title, base, cogs] = pick(OWN);
      }
      const price = giveaway ? 0 : Math.round((base * (0.75 + rand() * 0.6)) / 100) * 100;
      const coupon = !giveaway && rand() < 0.1 ? 200 : 0;
      const post = price - coupon;
      const buyerShip = giveaway ? 0 : 599;
      const salesTax = giveaway ? 0 : pct(post, 700);
      const buyerPaid = post + buyerShip + salesTax;
      const commission = giveaway ? 0 : pct(post, 800);
      const processing = giveaway ? 0 : pct(buyerPaid, 290) + 30;
      const taxOnCommission = !giveaway && rand() < 0.2 ? pct(commission, 600) : 0;
      const sellerShip = giveaway ? 599 : 0;
      const net = post - commission - processing - taxOnCommission - sellerShip;
      const day = show.day;
      rows.push({
        REPORT_START_DATE: start, WEEK_NUMBER: weekNo,
        ORDER_PLACED_AT_UTC: `${day}T${String(1 + Math.floor(i / 8)).padStart(2, "0")}:${String((i * 7) % 60).padStart(2, "0")}:00Z`,
        TRANSACTION_COMPLETED_AT_UTC: `${day}T23:59:00Z`,
        SELLER_ID: "seller_synthetic_001", TRANSACTION_TYPE: "ORDER_EARNINGS", TRANSACTION_MESSAGE: "",
        ORDER_ID: `SYN-${oid}`, LISTING_TITLE: title, LISTING_DESCRIPTION: "Synthetic listing",
        PRODUCT_CATEGORY: /Pokemon|Eevee|Charizard|Umbreon|Blastoise|holos/.test(title) ? "Trading Card Games" : "Sports Cards",
        BUY_FORMAT: giveaway ? "GIVEAWAY" : rand() < 0.8 ? "AUCTION" : "BUY_IT_NOW", SALE_TYPE: "LIVESTREAM",
        QUANTITY_SOLD: 1, SKU: consigned ? `${title.slice(-3, -1)}-${String(oid).slice(-4)}` : "",
        COST_OF_GOODS: cogs !== null && rand() < 0.5 ? c2(cogs) : "",
        LIVESTREAM_ID: show.id, LIVESTREAM_TITLE: show.title,
        BUYER_NAME: `Synthetic Buyer ${String(oid % 97).padStart(2, "0")}`, BUYER_STATE: pick(STATES), BUYER_COUNTRY: "US",
        SHIPMENT_ID: `SHP-${ship++}`, TRANSACTION_CURRENCY: "USD", TRANSACTION_AMOUNT: c2(net), BUYER_PAID: c2(buyerPaid),
        ORIGINAL_ITEM_PRICE: c2(price), COUPON_COST: c2(coupon), POST_COUPON_PRICE: c2(post), SHIPPING_FEE: c2(sellerShip),
        COMMISSION_FEE: c2(commission), PAYMENT_PROCESSING_FEE: c2(processing), TAX_ON_COMMISSION_FEE: c2(taxOnCommission),
        TAX_ON_PAYMENT_PROCESSING_FEE: "0.00", LEDGER_TRANSACTION_ID: `LTX-${led++}`,
      });
    }
    rows.push({
      REPORT_START_DATE: start, WEEK_NUMBER: weekNo, TRANSACTION_COMPLETED_AT_UTC: `${show.day}T23:59:00Z`,
      SELLER_ID: "seller_synthetic_001", TRANSACTION_TYPE: "TIPS", TRANSACTION_MESSAGE: "Tip from viewer", ORDER_ID: "",
      LIVESTREAM_ID: show.id, LIVESTREAM_TITLE: show.title, TRANSACTION_CURRENCY: "USD",
      TRANSACTION_AMOUNT: c2(500 + Math.floor(rand() * 4) * 250), LEDGER_TRANSACTION_ID: `LTX-${led++}`,
    });
  }
  return [
    ...rows,
    ...extraRows.map((r) => ({ ...r, REPORT_START_DATE: start, WEEK_NUMBER: weekNo, SELLER_ID: "seller_synthetic_001", TRANSACTION_CURRENCY: "USD" })),
  ];
}

mkdirSync("fixtures", { recursive: true });
mkdirSync("public/samples", { recursive: true });

const w46 = week({
  start: "2026-11-09", weekNo: 46, idStart: 41000,
  shows: [
    { id: "LS-7781", title: "Sunday Night Slab Breaks", day: "2026-11-09", items: 22 },
    { id: "LS-7804", title: "Pokemon Tuesday Rips", day: "2026-11-11", items: 18 },
  ],
});
const consignedSale = w46.find((r) => r.TRANSACTION_TYPE === "ORDER_EARNINGS" && /\[MR\]/.test(r.LISTING_TITLE));
const ownSale = w46.find((r) => r.TRANSACTION_TYPE === "ORDER_EARNINGS" && !/\[/.test(r.LISTING_TITLE) && r.POST_COUPON_PRICE !== "0.00");
const zeroFees = { COMMISSION_FEE: "0.00", PAYMENT_PROCESSING_FEE: "0.00", TAX_ON_COMMISSION_FEE: "0.00", TAX_ON_PAYMENT_PROCESSING_FEE: "0.00", SHIPPING_FEE: "0.00" };
// Partial refund on an own sale, reported in the same week.
w46.push({ ...ownSale, ...zeroFees, TRANSACTION_TYPE: "ORDER_REFUND", TRANSACTION_MESSAGE: "Partial refund - corner damage", TRANSACTION_AMOUNT: "-10.00", LEDGER_TRANSACTION_ID: "LTX-79999" });

// Full refund of a consigned sale arriving the FOLLOWING week (cross-week refund / clawback demo).
const fullRefund = -(Math.round(Number(consignedSale.TRANSACTION_AMOUNT) * 100) + Math.round(Number(consignedSale.PAYMENT_PROCESSING_FEE) * 100));
const w47 = week({
  start: "2026-11-16", weekNo: 47, idStart: 42000,
  shows: [
    { id: "LS-7852", title: "Sunday Night Slab Breaks", day: "2026-11-16", items: 20 },
    { id: "LS-7877", title: "Vintage & Graded Thursday", day: "2026-11-19", items: 14 },
  ],
  extraRows: [{
    ...consignedSale, ...zeroFees, TRANSACTION_TYPE: "ORDER_REFUND", TRANSACTION_MESSAGE: "Full refund - item not as described",
    TRANSACTION_COMPLETED_AT_UTC: "2026-11-18T15:00:00Z", TRANSACTION_AMOUNT: c2(fullRefund), LEDGER_TRANSACTION_ID: "LTX-89999",
  }],
});

const files = {
  "synthetic-whatnot-weekly-orders-2026-w46.csv": toCsv(HEADERS, w46),
  "synthetic-whatnot-weekly-orders-2026-w47.csv": toCsv(HEADERS, w47),
};

// A seller's own spreadsheet: Title Case, no fee columns (fees will be ESTIMATED and labelled).
const sheetHeaders = ["Date", "Show", "Order #", "Item", "Sold Price", "Shipping", "Status", "Cost"];
const sheet = [];
for (let i = 0; i < 24; i++) {
  const own = rand() < 0.7;
  const [title, base, cogs] = own ? pick(OWN) : [...pick(CONSIGNED), null];
  sheet.push({
    Date: `11/${String(3 + (i % 4) * 7).padStart(2, "0")}/2026`, Show: pick(["Vintage Fri", "Card Night"]),
    "Order #": `SHEET-${5000 + i}`, Item: title, "Sold Price": `$${c2(base)}`, Shipping: "$5.99",
    Status: i === 5 ? "Cancelled" : i === 9 ? "Refunded" : "Delivered", Cost: own && cogs ? `$${c2(cogs)}` : "",
  });
}
files["synthetic-seller-spreadsheet.csv"] = toCsv(sheetHeaders, sheet);

// Deliberately broken rows to exercise validation messages.
files["synthetic-broken-rows.csv"] = [
  "Order ID,Date,Item,Sold Price,Commission,Status",
  "BRK-1,11/05/2026,Good row,$25.00,$2.00,Completed",
  ",11/05/2026,Missing order id,$10.00,$0.80,Completed",
  "BRK-3,11/05/2026,Bad price,ten bucks,$0.80,Completed",
  "BRK-4,13/45/2026,Bad date,$12.00,$0.96,Completed",
  "BRK-5,11/06/2026,Weird status,$8.00,$0.64,Lost in space",
  "BRK-6,11/06/2026,Negative price,-$5.00,$0.00,Completed",
  "BRK-1,11/05/2026,Good row,$25.00,$2.00,Completed",
].join("\n") + "\n";

for (const [name, text] of Object.entries(files)) {
  writeFileSync(`fixtures/${name}`, text);
  writeFileSync(`public/samples/${name}`, text);
}
console.log(Object.entries(files).map(([f, t]) => `${f}: ${t.trim().split("\n").length - 1} rows`).join("\n"));
