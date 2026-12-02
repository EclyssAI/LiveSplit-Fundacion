// Seven flows recorded on the live public demo (synthetic sample data). Each cue = the caption shown from that moment.
// Captions only state what is on screen. Numbers are the demo's SAMPLE numbers; "kept" is shown as not final.

const tr = (p, text) => p.locator("tr", { hasText: text }).first();

module.exports = {
  // 1. Revenue vs. Reality: the overview waterfall, ending on "Incomplete" (never shown as final profit).
  revenue_reality_v1: {
    title: "Revenue vs. Reality",
    async run(a) {
      const p = a.page;
      await a.open("/app?demo=1");
      await a.scrollTo(tr(p, "Sold"), 150, 10);
      await a.start();
      a.cue("Sold $5,388 this week.", { sub: "Sample week, live demo" });
      await a.highlight(tr(p, "Sold"));
      await a.wait(2600);
      a.cue("Fees and refunds come out first.");
      await a.clearHighlights();
      await a.highlight(tr(p, "Platform fees"));
      await a.wait(900);
      await a.highlight(tr(p, "Refunds"));
      await a.wait(1800);
      a.cue("Your consignors' share: −$2,339.94");
      await a.clearHighlights();
      await a.highlight(tr(p, "Consignors"));
      await a.wait(2600);
      a.cue("Then costs, tips, shipping.");
      await a.clearHighlights();
      await a.scrollTo(tr(p, "Item costs"), 90, 900);
      await a.wait(1600);
      a.cue("Kept so far: $2,136.04", { sub: "Not final yet" });
      await a.highlight(tr(p, "You kept"));
      await a.wait(2400);
      a.cue("25 items have no cost yet.", { sub: "So it says “Needs review”" });
      await a.clearHighlights();
      await a.highlight(p.getByText(/Needs review: 25 items/).first(), 4);
      await a.wait(2800);
      a.cue("Revenue isn't what you kept.", { sub: "See every step from your report" });
      await a.wait(2000);
    },
  },

  // 2. The Late Refund: refund arrives after statement #1 was paid and lands on statement #2.
  late_refund_v1: {
    title: "The Late Refund",
    async run(a) {
      const p = a.page;
      await a.open("/app?demo=1&open=marcus");
      await a.scrollTo(p.getByText("Statement #1: paid in full").first(), 120, 10);
      await a.start();
      a.cue("You paid your consignor.", { sub: "Statement #1: $842.73, paid" });
      await a.highlight(p.getByText("Statement #1: paid in full").first());
      await a.wait(2600);
      a.cue("Then a refund shows up.");
      await a.clearHighlights();
      const refund = p.getByText(/Refund on order SYN-41013/).filter({ visible: true }).first().locator("xpath=..");
      await a.scrollTo(refund, 120, 1400);
      await a.highlight(refund);
      await a.wait(2400);
      a.cue("It lands on the next statement.", { sub: "−$39.28 at that sale's split" });
      await a.wait(2600);
      a.cue("Linked to the original sale.", { sub: "Order SYN-41013" });
      await a.clearHighlights();
      await a.highlight(p.getByText(/Refund on order SYN-41013/).filter({ visible: true }).first(), 4);
      await a.wait(2600);
      a.cue("The paid week stays closed.");
      await a.clearHighlights();
      const closed = p.getByText("Closed statements", { exact: true }).first();
      await a.scrollTo(closed, 60, 1500);
      await a.highlight(p.getByTestId("history-row").last());
      await a.wait(2800);
    },
  },

  // 3. Stop the Spreadsheet: close the week for every ready consignor in one go.
  stop_spreadsheet_v1: {
    title: "Stop the Spreadsheet",
    async run(a) {
      const p = a.page;
      await a.open("/app?demo=1");
      const week = p.getByText("This week", { exact: true }).first();
      await a.scrollTo(week, 16, 10);
      await a.start();
      a.cue("Monday. Every consignor wants a number.");
      await a.wait(2400);
      a.cue("One report in.", { sub: "2 statements ready to close" });
      await a.highlight(p.getByText(/2 statements ready to close/).first(), 4);
      await a.wait(2400);
      await a.clearHighlights();
      const btn = p.getByRole("button", { name: /Close all ready statements/ });
      await a.scrollTo(btn, 220, 700);
      a.cue("Close the week in one tap.");
      await a.wait(500);
      await a.tap(btn, 1400);
      a.cue("Every statement, with its total.", { sub: "Marcus $1,209.81 · Tasha $287.40" });
      await a.wait(2600);
      await a.tap(p.getByRole("dialog").getByRole("button", { name: /Close 2 statements/ }), 1200);
      a.cue("Closed. No spreadsheet.", { sub: "Closed statements never change" });
      await a.wait(2800);
    },
  },

  // 4. Split percentages: a split change becomes a new dated version; closed statements keep theirs.
  split_versions_v1: {
    title: "Split changes",
    async run(a) {
      const p = a.page;
      await a.open("/app?demo=1&open=marcus");
      const change = p.getByText("Change the split", { exact: true }).first();
      await a.scrollTo(change, 20, 10);
      await a.start();
      a.cue("New split with a consignor?", { sub: "70/30 → 80/20" });
      await a.wait(1800);
      await a.tap(p.getByRole("radio", { name: "80/20" }), 900);
      a.cue("It starts on a date you pick.");
      await a.highlight(p.getByLabel("Starts on"));
      await a.wait(2200);
      await a.clearHighlights();
      const save = p.getByRole("button", { name: "Save new version" });
      await a.scrollTo(save, 300, 700);
      await a.tap(save, 1200);
      a.cue("Saved as a new version.");
      const versions = p.getByText("Versions", { exact: true }).first();
      await a.scrollTo(versions, 30, 1100);
      await a.wait(2400);
      a.cue("The old one is still on record.");
      await a.wait(2400);
      a.cue("Closed weeks keep their split.", { sub: "Statement #1 still $842.73" });
      await a.scrollTo(p.getByText("Closed statements", { exact: true }).first(), 60, 1300);
      await a.highlight(p.getByTestId("history-row").last());
      await a.wait(2800);
    },
  },

  // 5. Missing item costs: unknown cost is not $0; the statement can't close until it's resolved.
  missing_costs_v1: {
    title: "Unknown is not $0",
    async run(a) {
      const p = a.page;
      await a.open("/app?demo=1&open=marcus");
      await p.getByLabel("Split on").selectOption({ index: 2 }); // After fees and item costs (set before recording)
      await p.getByRole("button", { name: "Save new version" }).tap();
      await a.wait(900);
      const dismiss = p.getByRole("button", { name: "Dismiss notification" });
      if (await dismiss.count()) await dismiss.first().tap();
      const blocker = p.getByText(/7 items need a cost before this week/).first();
      await a.scrollTo(blocker, 60, 10);
      await a.start();
      a.cue("A blank cost isn't $0.", { sub: "Split: after fees and item costs" });
      await a.wait(2400);
      a.cue("So this week can't close yet.", { sub: "7 items need a cost" });
      await a.highlight(blocker, 4);
      await a.wait(2600);
      await a.clearHighlights();
      const first = p.getByPlaceholder(/Unknown/).first();
      await a.scrollTo(first, 220, 1100);
      a.cue("Enter what you paid…");
      await first.tap();
      await first.pressSequentially("12", { delay: 260 });
      await a.wait(500);
      await a.tap(p.getByRole("button", { name: "Save cost" }).first(), 1200);
      a.cue("…or mark it $0 on purpose.", { sub: "Set $0 is a choice, not a default" });
      await a.highlight(p.getByRole("button", { name: "Set $0" }).first(), 4);
      await a.wait(2600);
      await a.clearHighlights();
      a.cue("Not final until it's known.");
      await a.scrollTo(p.getByText(/items need a cost before this week/).first(), 60, 1200);
      await a.wait(2600);
    },
  },

  // 6. Order ID traceability: every statement line carries its Order ID; export the closed statement.
  order_ids_v1: {
    title: "Which sale was that?",
    async run(a) {
      const p = a.page;
      await a.open("/app?demo=1&open=marcus");
      const opening = p.getByText(/Opening balance/).first();
      await a.scrollTo(opening, 30, 10);
      await a.start();
      a.cue("“Which sale was that?”", { sub: "Every consignor asks eventually" });
      await a.wait(2200);
      const line = p.getByText("SYN-42008").filter({ visible: true }).first();
      await a.scrollTo(line, 200, 1200);
      a.cue("Every line has its Order ID.");
      await a.highlight(line, 4);
      await a.wait(1200);
      await a.highlight(p.getByText("SYN-42009").filter({ visible: true }).first(), 4);
      await a.wait(1600);
      await a.clearHighlights();
      a.cue("Refunds too, tied to the sale.");
      await a.scrollTo(p.getByText(/Refund on order SYN-41013/).filter({ visible: true }).first(), 220, 1300);
      await a.highlight(p.getByText(/Refund on order SYN-41013/).filter({ visible: true }).first(), 4);
      await a.wait(2400);
      await a.clearHighlights();
      a.cue("Send the closed statement.", { sub: "PDF or CSV" });
      await a.scrollTo(p.getByText("Marcus R. (sample)", { exact: true }).first(), 40, 1600);
      await a.highlight(p.getByRole("button", { name: "Statement #1 PDF" }), 4);
      await a.wait(2800);
    },
  },

  // 7. Platform fees: fees read from the file, none estimated, and the total checks against the report.
  platform_fees_v1: {
    title: "Fees from your file",
    async run(a) {
      const p = a.page;
      await a.open("/app?demo=1");
      const kept = p.getByText("You kept", { exact: true }).first();
      await a.scrollTo(kept, 20, 10);
      await a.start();
      a.cue("Still estimating platform fees?");
      await a.wait(2200);
      a.cue("Use the fees in your report.", { sub: "Fees from file" });
      await a.highlight(p.getByText("Fees from file", { exact: true }).first(), 4);
      await a.wait(2600);
      await a.clearHighlights();
      a.cue("Then check the total.", { sub: "$4,683.38 in the file = $4,683.38 here" });
      await a.highlight(p.getByTestId("reconciliation-badge"), 4);
      await a.wait(3000);
      await a.clearHighlights();
      const note = p.getByText(/74 fees from file, 0 estimated/).first();
      await a.scrollTo(note, 250, 1400);
      a.cue("74 fees from the file. 0 guessed.", { sub: "Anything estimated gets a label" });
      await a.highlight(note, 4);
      await a.wait(3000);
    },
  },
};
