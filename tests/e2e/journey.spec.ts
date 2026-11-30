import { readFile } from "node:fs/promises";
import path from "node:path";
import { expect, test, type Download, type Page } from "@playwright/test";

const ROOT = process.cwd();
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
  test("landing → demo → import → split → statement → exports → errors → duplicates → interest", async ({ page }) => {
    await test.step("1. open the landing page with a clean browser", async () => {
      await freshStart(page);
      await page.reload();
      await expect(page.getByTestId("cta-demo").first()).toBeVisible();
    });

    await test.step("2. click the demo CTA → /app populated with sample data", async () => {
      await page.getByTestId("cta-demo").first().click();
      await expect(page).toHaveURL(/\/app$/);
      await expect(page.getByTestId("kpi-sold")).toHaveText("$2,425.00");
      await expect(page.getByTestId("demo-banner")).toContainText("sample data");
      await expect(page.getByTestId("kpi-kept")).toBeVisible();
    });

    await test.step("3. import next week's report (week 47) and confirm the mapping", async () => {
      await page.goto("/app/import");
      await page.getByTestId("sample-week47").click();
      await expect(page.getByTestId("import-preview")).toBeVisible();
      await expect(page.getByTestId("ignored-columns")).toContainText("BUYER_NAME");
      await expect(page.getByRole("combobox", { name: "File column for Order ID" })).toHaveValue("ORDER_ID");
      await page.getByTestId("mapping-confirm").click();
      const result = page.getByTestId("import-result");
      await expect(result).toContainText("1 refund matched");
      await expect(result).toContainText(/Duplicates skipped\s*0/);
      await expect(result).toContainText(/Sales accepted\s*34/);
    });

    await test.step("4. overview shows fees from file, refunds and a tie-out", async () => {
      await page.goto("/app");
      await expect(page.getByTestId("kpi-sold")).toHaveText("$5,388.00");
      await expect(page.getByTestId("kpi-fees")).toHaveText("−$631.74");
      await expect(page.getByTestId("kpi-refunds")).toHaveText("−$68.57");
      await expect(page.getByTestId("kpi-consignors")).toHaveText("−$2,339.94");
      await expect(page.getByText("Fees from file", { exact: true })).toBeVisible();
      await expect(page.getByTestId("reconciliation-badge")).toContainText("Ties out to your report");
      await expect(page.getByTestId("profit-status")).toContainText("Incomplete — 25 items missing cost");
    });

    await test.step("5. change Tasha's split 60 → 75 and see owed recalculate", async () => {
      await page.goto("/app/consignors");
      const row = page.getByTestId("consignor-row").filter({ hasText: "Tasha K. (sample)" });
      const owed = row.getByTestId("consignor-owed");
      await expect(owed).toHaveText("$287.40");
      await row.getByTestId("split-percent").fill("75");
      await expect(owed).toHaveText("$359.25");
      await expect(row).toContainText("You keep 25%");
      // the change survives a reload (persisted through the store)
      await page.reload();
      await expect(page.getByTestId("consignor-row").filter({ hasText: "Tasha K. (sample)" }).getByTestId("consignor-owed")).toHaveText("$359.25");
    });

    await test.step("6. Marcus's statement shows the late-refund clawback; overpaying turns the balance into a deduction", async () => {
      const row = page.getByTestId("consignor-row").filter({ hasText: "Marcus R. (sample)" });
      await row.getByRole("link", { name: "Open statement" }).click();
      await expect(page).toHaveURL(/\/app\/consignors\/csg_/);
      await expect(page.getByTestId("statement-clawbacks")).toHaveText("−$39.28");
      await expect(page.getByTestId("statement-late-refund").or(page.getByText("Late refund").first()).first()).toBeVisible();
      const balance = page.getByTestId("statement-balance");
      await expect(balance).toHaveText("$1,209.81");
      await page.getByTestId("payout-amount").fill("1300");
      await page.getByTestId("record-payout").click();
      await expect(balance).toHaveText("−$90.19");
      await expect(page.getByText("Clawback: deduct from next payout").first()).toBeVisible();
    });

    await test.step("7. export the statement as CSV and PDF", async () => {
      const [csv] = await Promise.all([page.waitForEvent("download"), page.getByTestId("export-csv").click()]);
      expect(csv.suggestedFilename()).toMatch(/^statement-marcus-r-sample\.csv$/);
      const csvText = (await downloadText(csv)).toString("utf8");
      expect(csvText).toContain("Order ID");
      expect(csvText).toContain("SYN-");
      expect(csvText).toContain("BALANCE");

      const [pdf] = await Promise.all([page.waitForEvent("download"), page.getByTestId("export-pdf").click()]);
      expect(pdf.suggestedFilename()).toMatch(/\.pdf$/);
      const bytes = await downloadText(pdf);
      expect(bytes.subarray(0, 4).toString("latin1")).toBe("%PDF");
    });

    await test.step("8. upload the broken file → readable row errors", async () => {
      await page.goto("/app/import");
      await page.getByTestId("file-input").setInputFiles(path.join(ROOT, "fixtures/synthetic-broken-rows.csv"));
      await expect(page.getByTestId("import-preview")).toBeVisible();
      await page.getByTestId("mapping-confirm").click();
      const issues = page.getByTestId("import-issues");
      await expect(issues).toContainText("Row 2: Order ID is empty.");
      await expect(issues).toContainText('Row 3: "ten bucks" in Sale price is not a valid amount.');
      await expect(page.getByTestId("import-result")).toContainText(/Rejected\s*3/);
    });

    await test.step("9. re-import week 47 → already imported, duplicates skipped", async () => {
      await confirmSample(page, "week47");
      const result = page.getByTestId("import-result");
      await expect(result).toContainText("This week is already imported. 0 new rows added.");
      await expect(result).toContainText(/Duplicates skipped\s*37/);
    });

    await test.step("10. landing pricing form → reserve the founding price", async () => {
      await page.goto("/");
      const pricing = page.getByTestId("pricing-section");
      await pricing.scrollIntoViewIfNeeded();
      await expect(pricing).toBeVisible();
      const form = page.getByTestId("interest-form");
      await form.getByTestId("interest-email").fill(`e2e+${Date.now()}-${test.info().project.name}@example.com`);
      await form.locator('select[name="sellerType"]').selectOption("cards_tcg");
      await form.locator("label").filter({ has: page.locator('input[name="consigns"][value="yes"]') }).click();
      await form.locator("label").filter({ has: page.locator('input[name="plan"][value="monthly_9_99"]') }).click();
      await expect(form.locator('input[name="consigns"][value="yes"]')).toBeChecked();
      await expect(form.locator('input[name="plan"][value="monthly_9_99"]')).toBeChecked();
      await form.getByTestId("interest-submit").click();
      await expect(page.getByTestId("interest-success")).toBeVisible();
    });
  });

  test("empty workspace shows the empty state, not a crash", async ({ page }) => {
    await freshStart(page);
    await page.goto("/app");
    await expect(page.getByText("Drop a weekly orders CSV to see your results.")).toBeVisible();
    await page.getByRole("button", { name: "Load sample data" }).click();
    await expect(page.getByTestId("kpi-sold")).toHaveText("$2,425.00");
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
  await expect(page.getByTestId("kpi-sold")).toHaveText("$2,425.00");
  await page.goto("/app/import");
  await page.getByTestId("sample-week47").click();
  await expect(page.getByTestId("import-preview")).toBeVisible();
  await shot("app-import-preview");
  await page.getByTestId("mapping-confirm").click();
  await expect(page.getByTestId("import-result")).toBeVisible();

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
