"use client";
import Link from "next/link";
import { useState } from "react";
import { ledgerToCsv, type Ledger } from "@/core";
import { Button, ButtonLink, cn, displayMoney, MoneyValue, Pill, SplitRail, useToast } from "@/components/ui";
import { track } from "@/lib/analytics";
import { BRAND_NAME } from "@/lib/brand";
import { startDemo, useWorkspace } from "@/lib/workspace-store";
import { EmptyState, PageHeader, PageSkeleton, Panel } from "./AppShell";
import { downloadBlob } from "./download";
import { formatDate, plural } from "./format";
import { ownerNameFn, periodOf, ProfitStatus } from "./shared";
import { ThisWeek } from "./ThisWeek";

export function ReconciliationBadge({ ledger }: { ledger: Ledger }) {
  const r = ledger.reconciliation;
  if (!r.available) {
    return (
      <p data-testid="reconciliation-badge" className="flex items-center gap-2 text-sm text-ink-2">
        <Pill kind="neutral">Not checked</Pill>
        Your file has no net amount column, so totals can&rsquo;t be tied out to it.
      </p>
    );
  }
  if (r.difference === 0) {
    return (
      <p data-testid="reconciliation-badge" className="flex flex-wrap items-center gap-2 text-sm text-ink-2">
        <Pill kind="complete">Ties out to your report</Pill>
        <span className="tnum">
          {displayMoney(r.fileTotal)} in the file = {displayMoney(r.computedTotal)} here, across {plural(r.linesCompared, "line")}
        </span>
      </p>
    );
  }
  return (
    <p data-testid="reconciliation-badge" className="flex flex-wrap items-center gap-2 text-sm text-ink-2">
      <Pill kind="review">Differs by {displayMoney(r.difference)}</Pill>
      <span className="tnum">
        File {displayMoney(r.fileTotal)}, here {displayMoney(r.computedTotal)}. {plural(r.mismatchedLines, "line")} don&rsquo;t match.
      </span>
      <Link href="/app/sales?review=1" className="type-label text-ink underline underline-offset-4">
        Show lines
      </Link>
    </p>
  );
}

function ShowBars({ ledger }: { ledger: Ledger }) {
  const shows = [...ledger.byShow].sort((a, b) => (b.firstDate ?? "").localeCompare(a.firstDate ?? "")).slice(0, 12);
  // Geometry only: shared scale where the largest Sold = 100%.
  const max = Math.max(1, ...shows.map((s) => s.totals.gross));
  return (
    <table className="w-full table-fixed border-separate border-spacing-0 text-table">
      <caption className="sr-only">Sold and kept per show, newest first</caption>
      <colgroup>
        <col className="w-[44%] sm:w-[34%]" />
        <col className="hidden sm:table-column" />
        <col className="w-[28%] sm:w-[8rem]" />
        <col className="w-[28%] sm:w-[8rem]" />
      </colgroup>
      <thead>
        <tr className="text-left text-sm text-ink-2">
          <th scope="col" className="pb-2 type-label">
            Show
          </th>
          <th scope="col" className="hidden pb-2 sm:table-cell">
            <span className="sr-only">Bar</span>
          </th>
          <th scope="col" className="pb-2 text-right type-label">
            Sold
          </th>
          <th scope="col" className="pb-2 text-right type-label">
            Kept
          </th>
        </tr>
      </thead>
      <tbody>
        {shows.map((s) => {
          const loss = s.totals.estimatedProfit < 0;
          return (
            <tr key={s.show}>
              <th scope="row" className="border-t border-line py-2.5 pr-3 text-left align-middle type-ui">
                <span className="block truncate text-ink">{s.show}</span>
                <span className="block text-sm text-ink-3">{s.firstDate ? formatDate(s.firstDate) : "No date"}</span>
              </th>
              <td className="hidden border-t border-line py-2.5 pr-4 align-middle sm:table-cell" aria-hidden>
                <div className={cn("relative h-3 rounded-xs bg-sunken", loss && "outline outline-1 outline-negative")} style={{ width: `${(s.totals.gross / max) * 100}%` }}>
                  {!loss ? (
                    <div
                      className="absolute inset-y-0 left-0 rounded-xs bg-kept transition-[width] duration-[var(--motion-tally)] ease-[var(--ease-out)]"
                      style={{ width: `${s.totals.gross ? Math.max(0, (s.totals.estimatedProfit / s.totals.gross) * 100) : 0}%` }}
                    />
                  ) : null}
                </div>
              </td>
              <td className="border-t border-line py-2.5 text-right align-middle">
                <MoneyValue cents={s.totals.gross} />
              </td>
              <td className="border-t border-line py-2.5 text-right align-middle">
                <MoneyValue cents={s.totals.estimatedProfit} tone="kept" animate />
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function OverviewScreen({ demoLoading = false, demoError = null }: { demoLoading?: boolean; demoError?: string | null }) {
  const { ready, workspace, ledger } = useWorkspace();
  const toast = useToast();
  const [loadingSample, setLoadingSample] = useState(false);

  if (!ready || demoLoading) {
    return (
      <>
        {demoLoading ? <p className="mb-4 text-base text-ink-2">Loading sample shows…</p> : null}
        <PageSkeleton />
      </>
    );
  }

  if (workspace.lines.length === 0) {
    return (
      <>
        <PageHeader title="Overview" />
        {demoError ? (
          <div role="alert" className="mb-4 flex flex-wrap items-center gap-3 rounded-md border border-negative bg-negative-soft px-4 py-3 text-negative">
            Sample data couldn&rsquo;t load. Reload the page.
            <Button size="sm" onClick={() => location.reload()}>
              Reload
            </Button>
          </div>
        ) : null}
        <EmptyState message="Drop a weekly orders CSV to see your results.">
          <ButtonLink href="/app/import" variant="primary">
            Upload CSV
          </ButtonLink>
          <Button
            loading={loadingSample}
            loadingLabel="Loading sample…"
            onClick={async () => {
              setLoadingSample(true);
              const r = await startDemo();
              setLoadingSample(false);
              if (!r.ok) toast({ message: r.error, tone: "error" });
            }}
          >
            Load sample data
          </Button>
        </EmptyState>
      </>
    );
  }

  const t = ledger.totals;
  const period = periodOf(ledger);
  const ownerName = ownerNameFn(workspace);
  const fs = ledger.feeSourceSummary;
  const matchedRefunds = ledger.adjustments.filter((a) => a.adjustment.kind === "refund" && a.matchedLineId);
  const unmatched = ledger.adjustments.filter((a) => a.adjustment.kind === "refund" && !a.matchedLineId);
  const reviewIssues = ledger.issues.filter((i) => i.severity !== "info");
  const missingCostIssues = ledger.issues.filter((i) => i.code === "missing_cost").length;

  return (
    <>
      <PageHeader
        title="Overview"
        meta={`${period ? `${period}: ` : ""}${plural(t.lines, "sale")} across ${plural(ledger.byShow.length, "show")}`}
        actions={
          <Button
            onClick={() => {
              downloadBlob(ledgerToCsv(ledger, ownerName), `${BRAND_NAME.toLowerCase()}-ledger.csv`, "text/csv;charset=utf-8");
              track("export_csv", { kind: "ledger" });
              toast({ message: "Ledger exported" });
            }}
          >
            Export ledger CSV
          </Button>
        }
      />

      {ledger.consignors.length ? (
        <ThisWeek workspace={workspace} ledger={ledger} />
      ) : (
        <Panel title="This week" id="this-week">
          <p className="text-base text-ink-2">
            No consignors yet.{" "}
            <Link href="/app/consignors" className="type-label text-ink underline underline-offset-4">
              Add one
            </Link>
            , or tag listings with [TAG] and we&rsquo;ll find them. Their weekly statements show up here.
          </p>
        </Panel>
      )}

      <section aria-labelledby="kept-title" className="mt-6 rounded-md border border-line bg-surface">
        <div className="flex flex-col gap-4 border-b border-line px-4 py-5 sm:flex-row sm:items-end sm:justify-between sm:px-6">
          <div>
            <h2 id="kept-title" className="text-base type-label text-ink-2">
              {t.estimatedProfit < 0 ? "You lost" : "You kept"}
            </h2>
            <MoneyValue cents={t.estimatedProfit} tone="kept" size="3xl" animate data-testid="kpi-kept" className="sm:text-[2.75rem] sm:leading-[3rem]" />
            <div className="mt-2 flex flex-wrap gap-2">
              <ProfitStatus complete={t.profitComplete} missing={t.ownLinesMissingCost} />
              {t.feesEstimated > 0 ? <Pill kind="estimated">Fees estimated</Pill> : <Pill kind="file">Fees from file</Pill>}
            </div>
          </div>
          <div className="sm:max-w-[26rem] sm:text-right">
            <ReconciliationBadge ledger={ledger} />
          </div>
        </div>
        <div className="px-4 py-5 sm:px-6">
          <SplitRail
            sold={t.gross}
            fees={t.fees.total}
            refunds={t.refunds}
            sellerShipping={t.sellerShipping}
            consignors={t.consignorShare}
            itemCosts={t.itemCosts}
            expenses={t.expenses}
            tips={t.tips}
            otherAdjustments={t.otherAdjustments}
            kept={t.estimatedProfit}
            feesEstimated={t.feesEstimated > 0}
            estimatedNote={workspace.settings.feeModel.label}
            missingCostCount={t.ownLinesMissingCost}
            testIds={{ sold: "kpi-sold", fees: "kpi-fees", refunds: "kpi-refunds", consignors: "kpi-consignors" }}
          />
          <p className="mt-4 text-sm text-ink-2">
            {fs.file} {fs.file === 1 ? "fee" : "fees"} from file, {fs.estimated} estimated
            {fs.none ? `, ${fs.none} missing` : ""}.
            {matchedRefunds.length
              ? ` ${plural(matchedRefunds.length, "refund")} matched to ${matchedRefunds.length === 1 ? "its" : "their"} sale (${matchedRefunds
                  .map((a) => a.adjustment.orderId)
                  .filter(Boolean)
                  .join(", ")}).`
              : ""}
            {unmatched.length ? ` ${plural(unmatched.length, "refund")} without a matching sale in this workspace.` : ""}
          </p>
          {!t.profitComplete ? (
            <p className="mt-2 text-sm">
              <Link href="/app/sales?cost=missing" className="type-label text-ink underline underline-offset-4">
                Add costs for {plural(t.ownLinesMissingCost, "item")}
              </Link>
            </p>
          ) : null}
        </div>
      </section>

      <Panel className="mt-6" title="By show" id="by-show">
        <ShowBars ledger={ledger} />
      </Panel>

      <Panel
        className="mt-6"
        title="Rows to check"
        id="issues"
        data-testid="issues-summary"
        actions={
          reviewIssues.length ? (
            <Link href="/app/sales?review=1" className="text-sm type-label text-ink underline-offset-4 hover:underline">
              Review in sales
            </Link>
          ) : null
        }
      >
        {reviewIssues.length === 0 && missingCostIssues === 0 ? (
          <p className="text-base text-ink-2">Nothing to review. Every row ties out.</p>
        ) : (
          <>
            <p className="mb-3 text-base text-ink-2">
              {reviewIssues.length ? `${plural(reviewIssues.length, "row")} need${reviewIssues.length === 1 ? "s" : ""} review. ` : ""}
              {missingCostIssues ? `${plural(missingCostIssues, "item")} ${missingCostIssues === 1 ? "has" : "have"} no cost yet.` : ""}
            </p>
            {reviewIssues.length ? (
              <ul className="flex flex-col gap-2">
                {reviewIssues.slice(0, 5).map((i, idx) => (
                  <li key={`${i.code}-${i.lineId ?? i.row ?? idx}`} className="flex items-start gap-2 text-table">
                    <Pill kind="review" className="mt-[-1px]">
                      Needs review
                    </Pill>
                    <span className="text-ink">{i.message}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </>
        )}
      </Panel>
    </>
  );
}
