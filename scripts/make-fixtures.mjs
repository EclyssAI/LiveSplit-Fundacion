// Generates SYNTHETIC fixtures. No real seller, buyer or order data is used. All values are invented.
// Column names follow the OFFICIAL "Metric Definitions" of the Seller Weekly Orders Report help article
// (read 2026-11-30, see docs/WHATNOT_DATA_CONTRACT.md). The literal CSV header spelling is NOT published,
// so a second variant uses the UPPER_SNAKE spelling reported publicly; the parser accepts both.
// Documentation compatibility is NOT validation with real files.
// Run: node scripts/make-fixtures.mjs
import { writeFileSync, mkdirSync } from "node:fs";

let seed = 20261130;
const rand = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
const pick = (a) => a[Math.floor(rand() * a.length)];
const c2 = (cents) => (cents / 100).toFixed(2);
const pct = (cents, bps) => Math.round((cents * bps) / 10000);

const HEADERS = ["Report Start Date", "Week Number", "Order Placed At UTC", "Transaction Completed at UTC", "Transaction Type", "Transaction Message", "Order ID", "Listing Title", "Listing Description", "Product Category", "Buy Format", "Sale Type", "Quantity Sold", "SKU", "Cost of Goods", "Livestream ID", "Livestream Title", "Buyer Name", "Buyer State", "Buyer Country", "Shipment ID", "Transaction Currency", "Transaction Amount", "Buyer Paid", "Original Item Price", "Coupon Cost", "Post Coupon Price", "Shipping Fee", "Commission Fee", "Payment Processing Fee", "Tax on Commission", "Tax on Payment Processing Fee", "Ledger Transaction ID"];
const toSnake = (h) => h.toUpperCase().replace(/[^A-Z0-9]+/g, "_");

const csvCell = (v) => {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const toCsv = (headers, rows, rename = (h) => h) =>
  [headers.map(rename).join(","), ...rows.map((r) => headers.map((h) => csvCell(r[h])).join(","))].join("\n") + "\n";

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
let ledgerSeq = 700000;
const ltx = () => `LTX-${ledgerSeq++}`;

function week({ start, weekNo, shows, idStart, extraRows = [] }) {
  const rows = [];
  let oid = idStart;
  let ship = 9000 + idStart;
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
        "Report Start Date": start, "Week Number": weekNo,
        "Order Placed At UTC": `${day}T${String(1 + Math.floor(i / 8)).padStart(2, "0")}:${String((i * 7) % 60).padStart(2, "0")}:00Z`,
        "Transaction Completed at UTC": `${show.completed ?? day}T23:59:00Z`,
        "Transaction Type": "Order Earnings", "Transaction Message": "",
        "Order ID": `SYN-${oid}`, "Listing Title": title, "Listing Description": "Synthetic listing",
        "Product Category": /Pokemon|Eevee|Charizard|Umbreon|Blastoise|holos|Paldean/.test(title) ? "Trading Card Games" : "Sports Cards",
        "Buy Format": giveaway ? "Giveaway" : rand() < 0.8 ? "Auction" : "Buy-it-Now", "Sale Type": "",
        "Quantity Sold": 1, SKU: consigned ? `${title.slice(-3, -1)}-${String(oid).slice(-4)}` : "",
        "Cost of Goods": cogs !== null && rand() < 0.5 ? c2(cogs) : "",
        "Livestream ID": show.id, "Livestream Title": show.title,
        "Buyer Name": `Synthetic Buyer ${String(oid % 97).padStart(2, "0")}`, "Buyer State": pick(STATES), "Buyer Country": "US",
        "Shipment ID": `SHP-${ship++}`, "Transaction Currency": "USD", "Transaction Amount": c2(net), "Buyer Paid": c2(buyerPaid),
        "Original Item Price": c2(price), "Coupon Cost": coupon ? c2(-coupon) : "0.00", "Post Coupon Price": c2(post), "Shipping Fee": c2(sellerShip),
        "Commission Fee": c2(commission), "Payment Processing Fee": c2(processing), "Tax on Commission": c2(taxOnCommission),
        "Tax on Payment Processing Fee": "0.00", "Ledger Transaction ID": ltx(),
      });
    }
    rows.push({
      "Report Start Date": start, "Week Number": weekNo, "Transaction Completed at UTC": `${show.day}T23:59:00Z`,
      "Transaction Type": "Tips", "Transaction Message": "Tip from viewer", "Order ID": "",
      "Livestream ID": show.id, "Livestream Title": show.title, "Buyer Name": "Synthetic Buyer 00", "Transaction Currency": "USD",
      "Transaction Amount": c2(500 + Math.floor(rand() * 4) * 250), "Ledger Transaction ID": ltx(),
    });
  }
  return [...rows, ...extraRows.map((r) => ({ ...r, "Report Start Date": start, "Week Number": weekNo, "Transaction Currency": r["Transaction Currency"] ?? "USD" }))];
}

/** Non-earnings rows only carry order/amount fields (listing fields are "ORDER_EARNINGS only"). */
const refundRow = (sale, type, amount, completed, message) => ({
  "Order Placed At UTC": "", "Transaction Completed at UTC": completed, "Transaction Type": type, "Transaction Message": message,
  "Order ID": sale["Order ID"], "Livestream ID": sale["Livestream ID"], "Livestream Title": sale["Livestream Title"],
  "Shipment ID": sale["Shipment ID"], "Transaction Currency": "USD", "Transaction Amount": c2(amount), "Ledger Transaction ID": ltx(),
});

mkdirSync("fixtures", { recursive: true });
mkdirSync("public/samples", { recursive: true });

const w46 = week({
  start: "2026-11-09", weekNo: 46, idStart: 41000,
  shows: [
    { id: "LS-7781", title: "Sunday Night Slab Breaks", day: "2026-11-09", items: 22 },
    { id: "LS-7804", title: "Pokemon Tuesday Rips", day: "2026-11-11", items: 18 },
  ],
});
const sales46 = w46.filter((r) => r["Transaction Type"] === "Order Earnings");
const consignedSale = sales46.find((r) => /\[MR\]/.test(r["Listing Title"]));
const ownSale = sales46.find((r) => !/\[/.test(r["Listing Title"]) && r["Post Coupon Price"] !== "0.00");
const ownNet = Math.round(Number(ownSale["Transaction Amount"]) * 100);
// Partial refund on an own sale in the same week (smaller than the sale's net, so it reads as partial).
w46.push(refundRow(ownSale, "Order Refund", -Math.min(200, Math.floor(ownNet / 3)), "2026-11-12T18:00:00Z", "Partial refund - corner damage"));

// Week 47: new sales + a FULL refund of a consigned week-46 sale (late refund → clawback on the next statement).
const fullRefund = -(Math.round(Number(consignedSale["Transaction Amount"]) * 100) + Math.round(Number(consignedSale["Payment Processing Fee"]) * 100));
const w47 = week({
  start: "2026-11-16", weekNo: 47, idStart: 42000,
  shows: [
    { id: "LS-7852", title: "Sunday Night Slab Breaks", day: "2026-11-16", items: 20 },
    { id: "LS-7877", title: "Vintage & Graded Thursday", day: "2026-11-19", items: 14 },
  ],
  extraRows: [
    refundRow(consignedSale, "Order Refund", fullRefund, "2026-11-18T15:00:00Z", "Full refund - item not as described"),
    // Shipment-level label adjustment: no Order ID; a seller cost, never split with a consignor.
    { "Transaction Completed at UTC": "2026-11-20T10:00:00Z", "Transaction Type": "Shipping Charge", "Transaction Message": "Label adjustment (weight)", "Order ID": "", "Shipment ID": "SHP-51007", "Transaction Amount": "-3.40", "Ledger Transaction ID": ltx() },
  ],
});

// Week 48 edge cases (not part of the demo): appeal won on the week-47 refund, refund shipping cost,
// a row in CAD (must be set aside), and an exact duplicate ledger transaction id.
const appeal = refundRow(consignedSale, "Appealed Order Refund", -fullRefund, "2026-11-24T12:00:00Z", "Refund appeal approved");
const refundShip = refundRow(consignedSale, "Order Refund Shipping Costs", -599, "2026-11-24T12:05:00Z", "Return label");
const w48 = week({
  start: "2026-11-23", weekNo: 48, idStart: 43000,
  shows: [{ id: "LS-7901", title: "Sunday Night Slab Breaks", day: "2026-11-23", items: 6 }],
  extraRows: [
    appeal,
    refundShip,
    { "Transaction Completed at UTC": "2026-11-25T09:00:00Z", "Transaction Type": "Tips", "Order ID": "", "Transaction Currency": "CAD", "Transaction Amount": "7.00", "Ledger Transaction ID": ltx() },
    { ...appeal },
  ],
});

const files = {
  "synthetic-whatnot-weekly-orders-2026-w46.csv": toCsv(HEADERS, w46),
  "synthetic-whatnot-weekly-orders-2026-w47.csv": toCsv(HEADERS, w47),
  "synthetic-whatnot-weekly-orders-2026-w48-edge-cases.csv": toCsv(HEADERS, w48),
  "synthetic-whatnot-weekly-orders-2026-w46-upper-snake.csv": toCsv(HEADERS, w46, toSnake),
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

// Formats LiveSplit must REJECT (shape from the official docs; values invented).
files["synthetic-whatnot-ledger-export.csv"] = [
  "Created date,Completed date,Transaction type,Message,Order ID,Listing ID,Amount,Status",
  "2026-11-09,2026-11-10,Sales,Order earnings,SYN-41001,LST-1,25.12,Completed",
  "2026-11-11,2026-11-11,Payout,Payout to bank,-,-,-400.00,Completed",
  "2026-11-12,,Sales,Order earnings,SYN-41030,LST-2,12.40,Processing",
].join("\n") + "\n";
files["synthetic-whatnot-api-financial-report.csv"] = [
  "transaction_completed_at_utc,order_placed_at_utc,seller_id,transaction_type,order_id,listing_title,transaction_currency,transaction_amount,post_coupon_price,seller_shipping_charge,commission_fee,commission_tax,processing_fee,processing_fee_tax,ledger_transaction_id",
  "2026-11-09T23:59:00Z,2026-11-09T01:00:00Z,seller_synthetic_001,ORDER_EARNINGS,SYN-41001,Card,USD,25.12,30.00,0.00,2.40,0.00,2.48,0.00,LTX-1",
].join("\n") + "\n";

for (const [name, text] of Object.entries(files)) {
  writeFileSync(`fixtures/${name}`, text);
  writeFileSync(`public/samples/${name}`, text);
}
console.log(Object.entries(files).map(([f, t]) => `${f}: ${t.trim().split("\n").length - 1} rows`).join("\n"));
