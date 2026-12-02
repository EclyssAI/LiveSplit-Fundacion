import { readFile } from "node:fs/promises";
import path from "node:path";
import { expect, test, type Download, type Page } from "@playwright/test";

const ROOT = process.cwd();
/** Set when testing the public demo deployment (uploads off, early-access list closed). */
const PUBLIC_DEMO = process.env.E2E_PUBLIC_DEMO === "1";
const SHOTS = path.join(ROOT, "docs/audit/screenshots");

/** "$1,234.56" / "−$5.00" → cents (test-side parsing of what the UI shows). */
function centsOf(text: string): number {
  const neg = /[−-]/.test(text);
  const digits = text.replace(/[^0-9.]/g, "");
  const v = Math.round(Number(digits) * 100);
  return neg ? -v : v;
}

async function freshStart(page: Page) {
  await page.goto("/");
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
}

async function confirmSample(page: Page, key: "week46" | "week47" | "spreadsheet" | "broken") {
  await page.getByTestId(`sample-${key}`).click();
  await expect(page.getByTestId("import-preview")).toBeVisible();
  await page.getByTestId("mapping-confirm").click();
  await expect(page.getByTestId("import-result")).toBeVisible();
}

async function downloadText(d: Download): Promise<Buffer> {
  const p = await d.path();
  return readFile(p);
}

test.describe("demo journey", () => {
  test("landing → statement in 2 clicks → demo → import → split → statement → exports → own file → interest", async ({ page }, info) => {
    const mobile = info.project.name === "mobile";

    await test.step("1. open the landing page with a clean browser", async () => {
      await freshStart(page);
      await page.reload();
      await expect(page.getByTestId("cta-demo").first()).toBeVisible();
      await expect(page.getByTestId("cta-demo").first()).toHaveText("Try the live demo");
      await expect(page.getByRole("banner").getByRole("img", { name: "ShowSplit" })).toBeVisible();
    });

    await test.step("2a. landing → Marcus's statement with the late-refund clawback (≤ 2 clicks)", async () => {
      await page.getByRole("link", { name: "Open this statement in the demo" }).click();
      await expect(page).toHaveURL(/\/app\/consignors\/csg_/);
      await expect(page.getByTestId("statement-clawbacks")).toHaveText("−$39.28");
      await expect(page.getByTestId("statement-balance")).toHaveText("$1,209.81");
    });

    await test.step("2b. the hero demo CTA opens the populated overview (weeks 46 + 47)", async () => {
      await page.goto("/");
      await page.getByTestId("cta-demo").first().click();
      await expect(page).toHaveURL(/\/app$/);
      await expect(page.getByTestId("kpi-sold")).toHaveText("$5,388.00");
      await expect(page.getByTestId("demo-banner")).toContainText("Sample data");
      if (mobile) await expect(page.getByRole("link", { name: "Upload CSV" })).toHaveCount(0);
    });

    await test.step("3. re-import week 47 → the dry run and the result both say everything is already imported", async () => {
      await page.goto("/app/import");
      await page.getByTestId("sample-week47").click();
      await expect(page.getByTestId("import-preview")).toBeVisible();
      await expect(page.getByTestId("ignored-columns")).toContainText("Buyer Name"); // official Title Case headers since V2
      await expect(page.getByTestId("dry-run-summary")).toContainText("already imported");
      await page.getByTestId("mapping-confirm").click();
      const result = page.getByTestId("import-result");
      await expect(result).toContainText("This week is already imported. 0 new rows added.");
      await expect(result).toContainText(/Duplicates skipped\s*38/); // V2 week-47 sample has 38 rows
    });

    await test.step("4. overview shows fees from file, refunds and a tie-out", async () => {
      await page.goto("/app");
      await expect(page.getByTestId("kpi-sold")).toHaveText("$5,388.00");
      await expect(page.getByTestId("kpi-fees")).toHaveText("−$631.74");
      await expect(page.getByTestId("kpi-refunds")).toHaveText("−$60.57"); // V2: shipping refunds are seller-level adjustments
      await expect(page.getByTestId("kpi-consignors")).toHaveText("−$2,339.94");
      await expect(page.getByText("Fees from file", { exact: true })).toBeVisible();
      await expect(page.getByTestId("reconciliation-badge")).toContainText("Ties out to your report");
      await expect(page.getByTestId("profit-status")).toContainText("Incomplete — 25 items missing cost");
    });

    await test.step("5. the list split is read-only; change Tasha's split 60 → 75 as a dated version and see owed recalculate", async () => {
      await page.goto("/app/consignors");
      const row = page.getByTestId("consignor-row").filter({ hasText: "Tasha K. (sample)" });
      const owed = row.getByTestId("consignor-owed");
      await expect(owed).toHaveText("$287.40");
      // V2b (audit M4): no one-tap presets in the list; versions are created only by the deliberate form.
      await expect(page.getByTestId("split-percent")).toHaveCount(0);
      await expect(row.getByTestId("split-readonly")).toContainText("60/40 on sale price");
      await expect(row.getByTestId("split-applies")).toContainText("Closed statements don't change.");
      await row.getByTestId("split-change").click();
      await expect(page).toHaveURL(/\/app\/consignors\/csg_[^#]+#split$/);
      await page.getByTestId("rule-percent").fill("75");
      await page.getByTestId("rule-save").click();
      await expect(page.getByTestId("rule-version")).toHaveCount(2);
      await page.goto("/app/consignors");
      const after = page.getByTestId("consignor-row").filter({ hasText: "Tasha K. (sample)" });
      await expect(after.getByTestId("consignor-owed")).toHaveText("$359.25");
      await expect(after).toContainText("You keep 25%");
      await page.reload();
      await expect(page.getByTestId("consignor-row").filter({ hasText: "Tasha K. (sample)" }).getByTestId("consignor-owed")).toHaveText("$359.25");
    });

    await test.step("6. Marcus's statement adds up; overpaying turns the balance into a deduction", async () => {
      const row = page.getByTestId("consignor-row").filter({ hasText: "Marcus R. (sample)" });
      await row.getByRole("link", { name: "Open statement" }).click();
      await expect(page).toHaveURL(/\/app\/consignors\/csg_/);
      await expect(page.getByTestId("statement-clawbacks")).toHaveText("−$39.28");
      // V2b (audit M3): the all-weeks view is a closed-by-default ledger disclosure, labelled "not a statement".
      const ledger = page.getByTestId("ledger");
      await expect(ledger).not.toHaveAttribute("open", "");
      await expect(ledger.getByTestId("ledger-not-statement")).toHaveText("Not a statement");
      await expect(page.getByTestId("statement-summary")).toBeHidden();
      await ledger.locator(":scope > summary").click();
      const summary = page.getByTestId("statement-summary");
      await expect(summary).toContainText("share before late refunds");
      await expect(summary).toContainText("$2,091.82");
      await expect(summary).toContainText("$2,052.54");
      await expect(summary).toContainText("−$842.73");
      await expect(page.locator("[data-testid=late-refund]:visible").first()).toContainText("−$39.28");
      const balance = page.getByTestId("statement-balance");
      await expect(balance).toHaveText("$1,209.81");
      await page.getByTestId("payout-amount").fill("1300");
      await page.getByTestId("record-payout").click();
      await expect(balance).toHaveText("−$90.19");
      await expect(page.getByText("Clawback: deduct from next payout").first()).toBeVisible();
    });

    await test.step("7. export the latest closed statement as CSV and PDF; the ledger CSV says it isn't a statement", async () => {
      const [csv] = await Promise.all([page.waitForEvent("download"), page.getByTestId("export-csv").click()]);
      expect(csv.suggestedFilename()).toBe("statement-1-marcus-r-sample.csv");
      const csvText = (await downloadText(csv)).toString("utf8");
      expect(csvText).toContain("Order ID");
      expect(csvText).toContain("SYN-");
      expect(csvText).toContain("CLOSING BALANCE");
      const [ledgerCsv] = await Promise.all([page.waitForEvent("download"), page.getByTestId("ledger-csv").click()]);
      expect(ledgerCsv.suggestedFilename()).toBe("ledger-marcus-r-sample.csv");
      expect((await downloadText(ledgerCsv)).toString("utf8")).toContain("LEDGER (ALL WEEKS)");

      const [pdf] = await Promise.all([page.waitForEvent("download"), page.getByTestId("export-pdf").click()]);
      expect(pdf.suggestedFilename()).toMatch(/\.pdf$/);
      const bytes = await downloadText(pdf);
      expect(bytes.subarray(0, 4).toString("latin1")).toBe("%PDF");
    });

    await test.step("8. own (broken) file in the sample workspace → clear sample first → row errors in the dry run", async () => {
      await page.goto("/app/import");
      if (PUBLIC_DEMO) {
        await expect(page.getByTestId("demo-upload-off")).toContainText("still being validated");
        await expect(page.getByTestId("file-input")).toHaveCount(0);
        return;
      }
      await page.getByTestId("file-input").setInputFiles(path.join(ROOT, "fixtures/synthetic-broken-rows.csv"));
      await expect(page.getByRole("dialog", { name: "Start with your own data?" })).toBeVisible();
      await page.getByTestId("confirm-own-data").click();
      await expect(page.getByTestId("import-preview")).toBeVisible();
      await expect(page.getByTestId("demo-banner")).toHaveCount(0);
      const issues = page.getByTestId("preview-issues");
      await expect(issues).toContainText("Row 2: Order ID is empty.");
      await expect(issues).toContainText('Row 3: "ten bucks" in Sale price is not a valid amount.');
      await expect(page.getByTestId("dry-run-summary")).toContainText("reject 3 rows");
      await page.getByTestId("mapping-confirm").click();
      await expect(page.getByTestId("import-result")).toContainText(/Rejected\s*3/);
      await expect(page.getByTestId("import-issues")).toContainText("Row 2: Order ID is empty.");
    });

    await test.step("9. a spreadsheet without fees → estimated fees are labelled", async () => {
      await page.getByTestId("sample-spreadsheet").click();
      await expect(page.getByTestId("import-preview")).toBeVisible();
      await page.getByTestId("mapping-confirm").click();
      await expect(page.getByTestId("import-result")).toContainText(/Sales accepted\s*24/);
      await page.goto("/app");
      await expect(page.getByText("Fees estimated").first()).toBeVisible();
      await expect(page.getByTestId("kpi-fees")).toContainText("≈");
    });

    await test.step("10. landing pricing form → join the early-access list", async () => {
      await page.goto("/");
      const pricing = page.getByTestId("pricing-section");
      await pricing.scrollIntoViewIfNeeded();
      await expect(pricing).toBeVisible();
      await expect(page.getByRole("link", { name: "Get early access — $9.99/month" }).first()).toBeVisible();
      if (await page.getByTestId("interest-closed").count()) {
        await expect(page.getByTestId("interest-closed")).toContainText("nothing is charged now");
        return;
      }
      const form = page.getByTestId("interest-form");
      await form.getByTestId("interest-email").fill(`e2e+${Date.now()}-${info.project.name}@example.com`);
      for (const [name, value] of [["sellsOnWhatnot", "yes"], ["consignors", "1-3"], ["wouldPay", "yes"]]) {
        await form.locator("label").filter({ has: page.locator(`input[name="${name}"][value="${value}"]`) }).click();
      }
      await form.getByTestId("interest-volunteer").check();
      await expect(form.getByTestId("interest-submit")).toHaveText("Get early access — $9.99/month");
      await form.getByTestId("interest-submit").click();
      await expect(page.getByTestId("interest-success")).toContainText("on the list");
    });
  });

  test("own file found tags → add consignor prefilled from the suggestion", async ({ page }) => {
    test.skip(PUBLIC_DEMO, "uploads are turned off on the public demo");
    await freshStart(page);
    await page.goto("/app/import");
    await page.getByTestId("file-input").setInputFiles(path.join(ROOT, "fixtures/synthetic-whatnot-weekly-orders-2026-w46.csv"));
    await page.getByTestId("mapping-confirm").click();
    await expect(page.getByTestId("tag-suggestions")).toContainText("Found [MR]");
    await page.goto("/app/consignors");
    await page.getByTestId("suggest-MR").click();
    await expect(page.getByTestId("add-consignor-tag")).toHaveValue("MR");
    await expect(page.getByTestId("add-consignor-name")).toBeFocused();
    await page.getByTestId("add-consignor-name").fill("Marcus");
    await page.getByRole("button", { name: "Add consignor", exact: true }).click();
    await expect(page.getByTestId("consignor-row").filter({ hasText: "Marcus" }).getByTestId("consignor-owed")).not.toHaveText("$0.00");
  });

  test("empty workspace shows the empty state, not a crash", async ({ page }) => {
    await freshStart(page);
    await page.goto("/app");
    await expect(page.getByText("Drop a weekly orders CSV to see your results.")).toBeVisible();
    await page.getByRole("button", { name: "Load sample data" }).click();
    await expect(page.getByTestId("kpi-sold")).toHaveText("$5,388.00");
  });

  test("invalid interest form explains what's missing", async ({ page }) => {
    await page.goto("/");
    test.skip((await page.getByTestId("interest-closed").count()) > 0, "early-access list is closed on this build");
    const form = page.getByTestId("interest-form");
    await form.getByTestId("interest-submit").click();
    await expect(form).toContainText("Tell us whether you sell on Whatnot.");
    for (const [name, value] of [["sellsOnWhatnot", "yes"], ["consignors", "0"], ["wouldPay", "maybe"]]) {
      await form.locator("label").filter({ has: page.locator(`input[name="${name}"][value="${value}"]`) }).click();
    }
    await form.getByTestId("interest-email").fill("not-an-email");
    await form.getByTestId("interest-submit").click();
    await expect(form).toContainText("Enter a valid email address.");
  });
});

test.describe("weekly settlement loop (v2)", () => {
  test("closed + paid history, late refund on the draft, rule versions, close, partial payment, cost blockers, rejected format", async ({ page }, info) => {
    test.setTimeout(120_000);
    const p = info.project.name;
    if (p === "mobile") await page.setViewportSize({ width: 390, height: 844 });
    const v2shot = async (name: string) => {
      const dismiss = page.getByRole("button", { name: "Dismiss notification" });
      if (await dismiss.isVisible()) await dismiss.click(); // toasts are transient; keep the evidence readable
      await page.waitForTimeout(450); // let tallies settle
      await page.screenshot({ path: path.join(SHOTS, `v2-${p}-${name}.png`), animations: "disabled" });
    };
    const openConsignor = async (name: string) => {
      await page.goto("/app/consignors");
      await page.getByTestId("consignor-row").filter({ hasText: name }).getByRole("link", { name: "Open statement" }).click();
      await expect(page.getByTestId("draft-statement")).toBeVisible();
    };

    await test.step("demo → overview shows each consignor's draft status", async () => {
      await freshStart(page);
      await page.goto("/app?demo=1");
      await expect(page.getByTestId("kpi-sold")).toHaveText("$5,388.00");
      await expect(page.getByTestId("overview-consignor").filter({ hasText: "Marcus" }).getByTestId("list-draft-status")).toHaveText("Draft");
      await expect(page.getByTestId("awaiting-payment")).toContainText("Every closed statement is paid.");
    });

    await test.step("Marcus: statement #1 is CLOSED and PAID; draft #2 carries the week-47 late refund", async () => {
      await openConsignor("Marcus");
      const row = page.locator("[data-testid=history-row]:visible");
      await expect(row).toHaveCount(1);
      await expect(row).toHaveAttribute("data-status", "PAID");
      await expect(row.getByTestId("history-status")).toHaveText("Paid");
      const draft = page.getByTestId("draft-statement");
      await expect(draft).toContainText("Statement #2");
      await expect(draft.getByTestId("draft-status")).toHaveText("Draft");
      const refund = draft.locator("[data-testid=entry-row][data-kind=refund]:visible");
      await expect(refund).toHaveCount(1);
      await expect(refund).toContainText("SYN-41013");
      await expect(refund).toContainText("Refund");
      await expect(refund.getByTestId("entry-amount")).toHaveText("−$39.28");
      await expect(draft.getByTestId("draft-closing")).toHaveText("$1,209.81");
      await expect(page.getByTestId("step-close")).toHaveAttribute("data-state", "current");
      // V2b (audit M1): Share / Record payment follow the latest CLOSED statement (#1, paid), not the draft.
      await expect(page.locator("[data-testid=due-chip]:visible")).toHaveAttribute("data-state", "done");
      await expect(page.locator("[data-testid=due-chip]:visible")).toContainText("Statement #1: paid in full");
      await v2shot("loop-marcus");
      await row.getByTestId("history-open").click();
      await expect(page.getByTestId("statement-detail")).toHaveAttribute("data-status", "PAID");
      await expect(page.getByTestId("paid-note")).toContainText("Paid in full");
    });

    await test.step("Marcus → 'after fees and costs': NOT FINAL, close disabled; Set $0 on each blocker → close enabled", async () => {
      await page.getByTestId("rule-base").selectOption("after_fees_and_costs");
      await expect(page.getByTestId("rule-effective")).toHaveValue("2026-11-16");
      await page.getByTestId("rule-save").click();
      await expect(page.getByTestId("rule-version")).toHaveCount(2);
      const draft = page.getByTestId("draft-statement");
      await expect(draft.getByTestId("draft-status")).toHaveAttribute("data-status", "NEEDS_REVIEW");
      await expect(draft.getByTestId("draft-not-final")).toBeVisible();
      const close = page.getByTestId("close-statement");
      await expect(close).toHaveAttribute("aria-disabled", "true");
      await expect(page.getByTestId("close-reasons")).toContainText("need a cost before this week can close");
      const blockers = page.locator("[data-testid=blocker][data-code=missing_cost]");
      const n = await blockers.count();
      expect(n).toBeGreaterThan(0);
      await page.getByTestId("draft-blockers").scrollIntoViewIfNeeded();
      await v2shot("draft-blocked");
      for (let i = n; i > 0; i--) {
        await blockers.first().getByTestId("blocker-set-zero").click();
        await expect(blockers).toHaveCount(i - 1);
      }
      if (await page.getByTestId("ack-estimated").isVisible()) await page.getByTestId("ack-estimated").check();
      await expect(close).not.toHaveAttribute("aria-disabled", "true");
    });

    await test.step("Tasha: new split version from the draft start is listed", async () => {
      await openConsignor("Tasha");
      await expect(page.getByTestId("rule-effective")).toHaveValue("2026-11-09");
      await page.getByTestId("rule-percent").fill("65");
      await page.getByTestId("rule-note").fill("New agreement (sample)");
      await page.getByTestId("rule-save").click();
      const versions = page.getByTestId("rule-version");
      await expect(versions).toHaveCount(2);
      await expect(versions.first()).toContainText("65%");
      await expect(versions.first()).toContainText("Nov 9, 2026");
      await expect(versions.first()).toContainText("New agreement (sample)");
      await page.getByTestId("rule-versions").scrollIntoViewIfNeeded();
      await v2shot("rule-history");
    });

    await test.step("Tasha: close statement #1 through Nov 15 → CLOSED in history → partial payment → PARTIALLY PAID", async () => {
      await page.getByTestId("draft-period-end").selectOption("2026-11-15");
      const close = page.getByTestId("close-statement");
      await expect(close).toHaveText("Close statement #1 through Nov 15, 2026");
      await close.click();
      await expect(page.getByRole("dialog", { name: "Close statement #1 through Nov 15, 2026?" })).toContainText(
        "Closed statements never change; later changes appear as corrections",
      );
      await page.getByTestId("close-confirm").click();
      const row = page.locator("[data-testid=history-row]:visible");
      await expect(row).toHaveCount(1);
      await expect(row).toHaveAttribute("data-status", "CLOSED");
      const detail = page.getByTestId("statement-detail");
      await expect(detail.getByTestId("detail-status")).toHaveText("Closed");
      await expect(page.getByTestId("draft-statement")).toContainText("Statement #2");
      const amount = page.getByTestId("statement-pay-amount");
      await expect(amount).not.toHaveValue("");
      await amount.fill("10");
      await page.getByTestId("statement-pay-submit").click();
      await expect(detail).toHaveAttribute("data-status", "PARTIALLY_PAID");
      await expect(row).toHaveAttribute("data-status", "PARTIALLY_PAID");
      await expect(row.getByTestId("history-status")).toHaveText("Partially paid");
      // the stepper's payment track now says #1 still has money due, next to draft #2's Import → Review → Close
      const chip = page.locator("[data-testid=due-chip]:visible");
      await expect(chip).toHaveAttribute("data-state", "due");
      await expect(chip).toContainText("Statement #1:");
      await expect(chip).toContainText("still to pay");
      await page.getByTestId("statement-history").evaluate((el) => el.scrollIntoView({ block: "start" }));
      await v2shot("closed-partial");
      const [csv] = await Promise.all([page.waitForEvent("download"), page.getByTestId("share-csv").click()]);
      expect(csv.suggestedFilename()).toBe("statement-1-tasha-k-sample.csv");
      expect((await downloadText(csv)).toString("utf8")).toContain("CLOSING BALANCE");
      await page.goto("/app");
      await expect(page.getByTestId("awaiting-payment")).toContainText("Tasha K. (sample), statement #1");
      await expect(page.getByTestId("overview-consignor").filter({ hasText: "Tasha" }).getByTestId("list-awaiting")).toContainText("#1 awaiting payment");
      await page.getByTestId("awaiting-payment").scrollIntoViewIfNeeded();
      await v2shot("overview");
    });

    await test.step("import the Ledger export → rejected with its reason, confirm disabled", async () => {
      await page.goto("/app/import");
      await page.getByTestId("sample-ledger").click();
      await expect(page.getByTestId("detected-format")).toContainText("Whatnot Ledger / Transactions export");
      await expect(page.getByTestId("format-rejected")).toContainText("only has net amounts");
      // V2b (audit m7): no greyed Confirm; say where the supported report is instead.
      await expect(page.getByTestId("mapping-confirm")).toHaveCount(0);
      await expect(page.getByTestId("where-weekly-report")).toContainText("Where do I find the Weekly Orders Report?");
      await expect(page.getByTestId("where-weekly-report")).toContainText("Financials");
      await v2shot("import-rejected");
    });

    await test.step("edge-case week 48: dry run shows duplicates and the segregated CAD row", async () => {
      await page.getByRole("button", { name: "Choose another file" }).first().click();
      await page.getByTestId("sample-w48").click();
      await expect(page.getByTestId("detected-format")).toContainText("Whatnot Weekly Orders Report");
      await expect(page.getByTestId("dry-run-facts")).toContainText(/Duplicates skipped\s*1/);
      await expect(page.getByTestId("segregated-currencies")).toContainText("1 row in CAD");
      await expect(page.getByTestId("preview-issues")).toContainText("1 row in CAD was set aside");
      await expect(page.getByTestId("dry-run-summary")).toContainText(/skip 1 duplicate[,.]/);
    });
  });
});

test.describe("weekly loop across consignors (v2b)", () => {
  test("landing statement #2 + 5-step loop; This week batch close; due chip; export latest statements", async ({ page }, info) => {
    test.setTimeout(120_000);
    const p = info.project.name;
    if (p === "mobile") await page.setViewportSize({ width: 390, height: 844 });
    const shot = async (name: string) => {
      await page.waitForTimeout(450); // let tallies settle
      await page.screenshot({ path: path.join(SHOTS, `v2b-${p}-${name}.png`), animations: "disabled" });
    };

    await test.step("landing: statement #2 (opening from #1, late refund, payment, closing) and the 5-step loop", async () => {
      await freshStart(page);
      await page.reload();
      const teaser = page.getByTestId("landing-statement");
      await teaser.scrollIntoViewIfNeeded();
      await expect(teaser).toContainText("Consignment statement #2");
      await expect(teaser).toContainText("Opening balance (statement #1)");
      await expect(teaser).toContainText("$842.73");
      await expect(teaser).toContainText("SYN-41013");
      await expect(teaser).toContainText("−$39.28");
      await expect(teaser).toContainText("Payment Nov 16, for #1");
      await expect(teaser).toContainText("$1,209.81");
      await expect(teaser).toContainText("Closing balance");
      await teaser.evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 24));
      await shot("landing-teaser");
      const loop = page.getByTestId("how-loop");
      await expect(loop.locator("li")).toHaveCount(5);
      for (const step of ["Import", "Review", "Close", "Share", "Record payment"]) await expect(loop).toContainText(step);
    });

    await test.step("consignors: export latest statements skips consignors with nothing closed", async () => {
      await page.goto("/app?demo=1");
      await expect(page.getByTestId("kpi-sold")).toHaveText("$5,388.00");
      await page.goto("/app/consignors");
      await expect(page.getByTestId("export-all-help")).toContainText("Skipped, nothing closed yet: Tasha K. (sample)");
      const downloads: string[] = [];
      page.on("download", (d) => downloads.push(d.suggestedFilename()));
      await page.getByTestId("export-all").click();
      await expect.poll(() => downloads.length).toBe(2);
      expect(downloads[0]).toBe("statement-1-marcus-r-sample.pdf");
      expect(downloads[1]).toMatch(/^latest-statements-\d{4}-\d{2}-\d{2}\.csv$/);
      page.removeAllListeners("download");
    });

    await test.step("overview: This week at the top; batch close through Sun, Nov 15 closes Tasha and skips Marcus with a reason", async () => {
      await page.goto("/app");
      const week = page.getByTestId("this-week");
      await expect(week).toBeVisible();
      const box = await week.boundingBox();
      const kept = await page.getByTestId("kpi-kept").boundingBox();
      expect(box!.y).toBeLessThan(kept!.y); // above "You kept"
      const marcus = week.getByTestId("overview-consignor").filter({ hasText: "Marcus" });
      const tasha = week.getByTestId("overview-consignor").filter({ hasText: "Tasha" });
      // The Sunday ending the latest data's week (Nov 22) is offered first: both consignors can close together.
      await expect(page.getByTestId("batch-close")).toHaveText("Close all ready statements through Sun, Nov 22");
      await expect(marcus.getByTestId("week-ready")).toHaveAttribute("data-ready", "true");
      // Pick the earlier week to exercise the skip path.
      await week.getByTestId("week-through").selectOption("2026-11-15");
      await expect(marcus.getByTestId("week-ready")).toHaveAttribute("data-ready", "false");
      await expect(marcus.getByTestId("week-ready")).toContainText("Statement #2 starts Nov 16");
      await expect(tasha.getByTestId("week-ready")).toHaveAttribute("data-ready", "true");
      const batch = page.getByTestId("batch-close");
      await expect(batch).toHaveText("Close all ready statements through Sun, Nov 15");
      await shot("overview-this-week");
      await batch.click();
      await expect(page.getByRole("dialog", { name: "Close 1 statement through Sun, Nov 15?" })).toContainText("Closed statements never change");
      await page.getByTestId("batch-confirm").click();
      const results = page.getByTestId("batch-results");
      await expect(results.locator("[data-testid=batch-result][data-outcome=closed]")).toContainText("Tasha K. (sample): Statement #1 closed through Nov 15, 2026");
      await expect(results.locator("[data-testid=batch-result][data-outcome=skipped]")).toContainText("Marcus R. (sample): skipped (Statement #2 starts Nov 16)");
      await expect(page.getByTestId("awaiting-payment")).toContainText("Tasha K. (sample), statement #1");
      // the next week on offer is the Sunday ending the latest data's week
      await expect(batch).toHaveText("Close all ready statements through Sun, Nov 22");
      await results.scrollIntoViewIfNeeded();
      await shot("overview-batch-closed");
    });

    await test.step("Tasha: the stepper shows #1 still to pay next to draft #2; Record payment opens #1", async () => {
      await page.getByTestId("this-week").getByRole("link", { name: "Tasha K. (sample)" }).first().click();
      await expect(page.getByTestId("draft-statement")).toContainText("Statement #2");
      const chip = page.locator("[data-testid=due-chip]:visible");
      await expect(chip).toHaveAttribute("data-state", "due");
      await expect(chip).toContainText("Statement #1:");
      await expect(chip).toContainText("still to pay");
      if (p === "mobile") {
        // m6: the sticky close bar is the close action; the stepper doesn't add a second one
        await expect(page.locator("[data-testid=loop-action]:visible")).toHaveCount(0);
      }
      await shot("consignor-loop-due");
      await page.locator("[data-testid=step-pay]:visible").click();
      await expect(page.getByTestId("statement-detail")).toHaveAttribute("data-status", "CLOSED");
      await expect(page.getByTestId("statement-pay-amount")).toBeInViewport();
      await page.getByTestId("statement-history").evaluate((el) => el.scrollIntoView({ block: "start" }));
      await shot("statement-history");
    });

    await test.step("consignors: every consignor now has a latest statement to export; owed sits under its label", async () => {
      await page.goto("/app/consignors");
      await expect(page.getByTestId("export-all-help")).not.toContainText("Skipped");
      const row = page.getByTestId("consignor-row").filter({ hasText: "Marcus" });
      const label = await row.getByText("Owed", { exact: true }).boundingBox();
      const value = await row.getByTestId("consignor-owed").boundingBox();
      expect(Math.abs(label!.x + label!.width - (value!.x + value!.width))).toBeLessThan(2); // right edges line up
    });

    await test.step("import a rejected format → no Confirm, where to find the right report", async () => {
      await page.goto("/app/import");
      await page.getByTestId("sample-ledger").click();
      await expect(page.getByTestId("format-rejected")).toBeVisible();
      await expect(page.getByTestId("mapping-confirm")).toHaveCount(0);
      await page.getByTestId("format-rejected").evaluate((el) => el.scrollIntoView({ block: "center" }));
      await shot("import-rejected");
    });
  });
});

test("screenshots for the audit", async ({ page }, info) => {
  test.setTimeout(120_000);
  const p = info.project.name;
  const shot = (name: string) => page.screenshot({ path: path.join(SHOTS, `${p}-${name}.png`), fullPage: true, animations: "disabled" });

  await freshStart(page);
  await page.reload();
  await page.waitForLoadState("networkidle");
  await shot("landing");

  await page.goto("/app?demo=1");
  await expect(page).toHaveURL(/\/app$/);
  await expect(page.getByTestId("kpi-sold")).toHaveText("$5,388.00");
  await page.goto("/app/import");
  await page.getByTestId("sample-broken").click();
  await expect(page.getByTestId("preview-issues")).toBeVisible();
  // viewport-only: the sticky confirm bar is shown where a user sees it
  await page.screenshot({ path: path.join(SHOTS, `${p}-app-import-preview.png`), animations: "disabled" });

  await page.goto("/app");
  await expect(page.getByTestId("kpi-sold")).toHaveText("$5,388.00");
  await page.waitForTimeout(500);
  await shot("app-overview");

  await page.goto("/app/consignors");
  await expect(page.getByTestId("consignor-row").first()).toBeVisible();
  await shot("app-consignors");

  await page.getByTestId("consignor-row").filter({ hasText: "Marcus" }).getByRole("link", { name: "Open statement" }).click();
  await expect(page.getByTestId("statement-clawbacks")).toHaveText("−$39.28");
  await shot("app-statement");

  await page.goto("/app/sales");
  await expect(page.getByText(/Showing \d+ sales/)).toBeVisible();
  await shot("app-sales");

  await page.goto("/app/settings");
  await expect(page.getByRole("heading", { name: "Settings", level: 1 })).toBeVisible();
  await shot("app-settings");
});

test("billing stays off by default: /account is closed, APIs refuse, demo needs no login", async ({ page, request }) => {
  await page.goto("/account");
  await expect(page.getByTestId("accounts-closed")).toBeVisible();
  await expect(page.getByRole("link", { name: "Log in" })).toHaveCount(0);
  const checkout = await request.post("/api/billing/checkout", { data: {} });
  expect(checkout.status()).toBe(503);
  const hook = await request.post("/api/stripe/webhook", { data: "{}", headers: { "stripe-signature": "t=1,v1=x" } });
  expect(hook.status()).toBe(503);
  const ws = await request.get("/api/workspace");
  expect(ws.status()).toBe(503);
  await page.goto("/app");
  await expect(page).toHaveURL(/\/app/);
});
