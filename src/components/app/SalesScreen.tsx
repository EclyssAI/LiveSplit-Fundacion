"use client";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { parseMoney, SELF_OWNER, type LineResult, type Workspace } from "@/core";
import { AffixInput, Button, cn, Field, Input, MoneyValue, Pill, Select, useToast } from "@/components/ui";
import { actions, useWorkspace } from "@/lib/workspace-store";
import { EmptyState, PageHeader, PageSkeleton, ButtonLink } from "./AppShell";
import { formatDate, plural } from "./format";
import { ownerNameFn } from "./shared";

const needsCost = (r: LineResult) => r.issues.some((i) => i.code === "missing_cost");
const needsReview = (r: LineResult) => r.issues.some((i) => i.severity !== "info");

function centsToInput(c: number | null): string {
  if (c === null) return "";
  return (c / 100).toFixed(2);
}

function OwnerSelect({ r, ws, label }: { r: LineResult; ws: Workspace; label: string }) {
  const toast = useToast();
  const override = ws.ownerOverrides[r.line.id];
  const name = ownerNameFn(ws);
  return (
    <Select
      aria-label={label}
      value={override ?? "auto"}
      className="h-9 min-w-[9rem] text-table"
      onChange={(e) => {
        const v = e.target.value;
        const res = actions.setOwner([r.line.id], v === "auto" ? null : v);
        if (!res.ok) toast({ message: res.error, tone: "error" });
        else toast({ message: v === "auto" ? `Order ${r.line.orderId} back to auto owner` : `Order ${r.line.orderId} now belongs to ${name(v)}` });
      }}
    >
      <option value="auto">Auto{override ? "" : `: ${name(r.owner)}`}</option>
      <option value={SELF_OWNER}>You</option>
      {ws.consignors.map((c) => (
        <option key={c.id} value={c.id}>
          {c.name}
        </option>
      ))}
    </Select>
  );
}

function CostInput({ r, label }: { r: LineResult; label: string }) {
  const toast = useToast();
  const [error, setError] = useState<string | null>(null);
  const save = (raw: string) => {
    const v = parseMoney(raw);
    if (v === undefined) {
      setError("Enter an amount like 12.50");
      return;
    }
    if (v !== null && v < 0) {
      setError("Cost can't be negative");
      return;
    }
    setError(null);
    if (v === r.cost && r.costSource === "manual") return;
    if (v === null && r.costSource !== "manual") return;
    const res = actions.setCost([r.line.id], v);
    if (!res.ok) setError(res.error);
    else toast({ message: v === null ? "Cost cleared" : "Cost saved" });
  };
  return (
    <div className="flex flex-col items-end">
      <AffixInput
        key={`${r.line.id}-${r.cost ?? "none"}`}
        prefix="$"
        aria-label={label}
        aria-invalid={error ? true : undefined}
        defaultValue={centsToInput(r.cost)}
        placeholder="Add cost"
        className="h-9 w-28 text-table"
        onBlur={(e) => save(e.currentTarget.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") save(e.currentTarget.value);
        }}
      />
      {error ? <span className="mt-1 text-sm text-negative">{error}</span> : null}
    </div>
  );
}

function ProfitCell({ r }: { r: LineResult }) {
  if (r.excluded) return <span className="text-sm text-ink-3">Excluded</span>;
  if (r.sellerProfit === null)
    return <Pill kind="incomplete">Cost missing</Pill>;
  return <MoneyValue cents={r.sellerProfit} tone="kept" />;
}

function Pills({ r }: { r: LineResult }) {
  return (
    <>
      {r.excluded ? <Pill kind="neutral">Cancelled</Pill> : null}
      {r.refund > 0 ? <Pill kind="refund">{r.clawback > 0 ? "Late refund" : "Refunded"}</Pill> : null}
      {r.owner !== SELF_OWNER ? (
        <Pill kind="consignor" title={r.ownerSource === "tag" ? "Matched by tag" : "Set by you"}>
          Consigned
        </Pill>
      ) : null}
      {needsReview(r) ? <Pill kind="review" /> : null}
    </>
  );
}

function SalesInner() {
  const params = useSearchParams();
  const { ready, workspace, ledger } = useWorkspace();
  const toast = useToast();
  const [show, setShow] = useState("all");
  const [owner, setOwner] = useState(params.get("owner") ?? "all");
  const [onlyCost, setOnlyCost] = useState(params.get("cost") === "missing");
  const [onlyReview, setOnlyReview] = useState(params.get("review") === "1");
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [bulkOwner, setBulkOwner] = useState("auto");
  const [bulkCost, setBulkCost] = useState("");
  const [bulkError, setBulkError] = useState<string | null>(null);

  if (!ready) return <PageSkeleton />;
  if (workspace.lines.length === 0) {
    return (
      <>
        <PageHeader title="Sales" />
        <EmptyState message="No sales yet. Import a weekly orders CSV to list every sale here.">
          <ButtonLink href="/app/import" variant="primary">
            Upload CSV
          </ButtonLink>
        </EmptyState>
      </>
    );
  }

  const ownerName = ownerNameFn(workspace);
  const shows = ledger.byShow.map((s) => s.show);
  const rows = ledger.lines.filter(
    (r) =>
      (show === "all" || (r.line.show ?? "Unassigned show") === show) &&
      (owner === "all" || r.owner === owner) &&
      (!onlyCost || needsCost(r)) &&
      (!onlyReview || needsReview(r)),
  );
  const visibleSelected = rows.filter((r) => selected.has(r.line.id)).map((r) => r.line.id);
  const allSelected = rows.length > 0 && visibleSelected.length === rows.length;
  const toggle = (id: string) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  return (
    <>
      <PageHeader
        title="Sales"
        meta={`${plural(ledger.lines.length, "sale")}. Set an owner or item cost on any row; totals update everywhere.`}
      />

      <form
        className="mb-4 grid grid-cols-2 gap-3 rounded-md border border-line bg-surface p-4 sm:grid-cols-4 sm:items-end"
        onSubmit={(e) => e.preventDefault()}
        aria-label="Filter sales"
      >
        <Field label="Show">
          {(ids) => (
            <Select {...ids} value={show} onChange={(e) => setShow(e.target.value)}>
              <option value="all">All shows</option>
              {shows.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Owner">
          {(ids) => (
            <Select {...ids} value={owner} onChange={(e) => setOwner(e.target.value)}>
              <option value="all">Everyone</option>
              <option value={SELF_OWNER}>You</option>
              {workspace.consignors.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <label className="touch-target flex h-10 items-center gap-2 text-base">
          <input type="checkbox" checked={onlyCost} onChange={(e) => setOnlyCost(e.target.checked)} className="size-4 accent-ink" />
          Needs cost
        </label>
        <label className="touch-target flex h-10 items-center gap-2 text-base">
          <input type="checkbox" checked={onlyReview} onChange={(e) => setOnlyReview(e.target.checked)} className="size-4 accent-ink" />
          Needs review
        </label>
      </form>

      <div
        className={cn(
          "sticky top-14 z-20 mb-4 flex flex-wrap items-end gap-3 rounded-md border border-ink bg-surface p-3 shadow-float lg:top-2",
          visibleSelected.length === 0 && "hidden",
        )}
        role="region"
        aria-label="Bulk edit"
      >
        <p className="w-full text-sm type-label text-ink sm:w-auto sm:self-center">{plural(visibleSelected.length, "row")} selected</p>
        <div className="flex items-end gap-2">
          <Field label="Owner">
            {(ids) => (
              <Select {...ids} value={bulkOwner} onChange={(e) => setBulkOwner(e.target.value)} className="h-9">
                <option value="auto">Auto (by tag)</option>
                <option value={SELF_OWNER}>You</option>
                {workspace.consignors.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Button
            size="sm"
            className="h-9"
            onClick={() => {
              const r = actions.setOwner(visibleSelected, bulkOwner === "auto" ? null : bulkOwner);
              toast(r.ok ? { message: `Owner set on ${plural(visibleSelected.length, "row")}` } : { message: r.error, tone: "error" });
            }}
          >
            Set owner
          </Button>
        </div>
        <div className="flex items-end gap-2">
          <Field label="Item cost" error={bulkError}>
            {(ids) => <Input {...ids} inputMode="decimal" value={bulkCost} onChange={(e) => setBulkCost(e.target.value)} placeholder="0.00" className="h-9 w-28 text-right tnum" />}
          </Field>
          <Button
            size="sm"
            className="h-9"
            onClick={() => {
              const v = parseMoney(bulkCost);
              if (v === undefined || (v !== null && v < 0)) {
                setBulkError("Enter an amount like 12.50");
                return;
              }
              setBulkError(null);
              const r = actions.setCost(visibleSelected, v);
              toast(r.ok ? { message: `Cost ${v === null ? "cleared" : "set"} on ${plural(visibleSelected.length, "row")}` } : { message: r.error, tone: "error" });
            }}
          >
            Set cost
          </Button>
        </div>
        <Button size="sm" variant="quiet" className="h-9" onClick={() => setSelected(new Set())}>
          Clear selection
        </Button>
      </div>

      <p className="mb-2 text-sm text-ink-2" aria-live="polite">
        Showing {plural(rows.length, "sale")}
        {rows.length !== ledger.lines.length ? ` of ${ledger.lines.length}` : ""}.
      </p>

      {rows.length === 0 ? (
        <EmptyState message="No sales match these filters.">
          <Button
            onClick={() => {
              setShow("all");
              setOwner("all");
              setOnlyCost(false);
              setOnlyReview(false);
            }}
          >
            Clear filters
          </Button>
        </EmptyState>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden overflow-x-auto rounded-md border border-line bg-surface md:block">
            <table className="w-full text-table">
              <caption className="sr-only">Sales lines</caption>
              <thead className="sticky top-0 bg-sunken text-left text-sm text-ink-2">
                <tr>
                  <th scope="col" className="w-10 px-3 py-2.5">
                    <input
                      type="checkbox"
                      aria-label="Select all shown rows"
                      checked={allSelected}
                      onChange={() => setSelected(allSelected ? new Set() : new Set(rows.map((r) => r.line.id)))}
                      className="size-4 accent-ink"
                    />
                  </th>
                  <th scope="col" className="px-3 py-2.5 type-label">Order ID</th>
                  <th scope="col" className="px-3 py-2.5 type-label">Item</th>
                  <th scope="col" className="px-3 py-2.5 type-label">Owner</th>
                  <th scope="col" className="px-3 py-2.5 text-right type-label">Sale</th>
                  <th scope="col" className="px-3 py-2.5 text-right type-label">Fees</th>
                  <th scope="col" className="px-3 py-2.5 text-right type-label">Refund</th>
                  <th scope="col" className="px-3 py-2.5 text-right type-label">Net</th>
                  <th scope="col" className="px-3 py-2.5 text-right type-label">Item cost</th>
                  <th scope="col" className="px-3 py-2.5 text-right type-label">Your profit</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const sel = selected.has(r.line.id);
                  return (
                    <tr
                      key={r.line.id}
                      className={cn(
                        "border-t border-line align-middle hover:bg-sunken",
                        sel && "shadow-[inset_2px_0_0_var(--color-ink)]",
                        needsReview(r) && !sel && "shadow-[inset_3px_0_0_var(--color-warning)]",
                        r.excluded && "text-ink-3",
                      )}
                    >
                      <td className="px-3 py-2">
                        <input type="checkbox" aria-label={`Select order ${r.line.orderId}`} checked={sel} onChange={() => toggle(r.line.id)} className="size-4 accent-ink" />
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 order-id">{r.line.orderId}</td>
                      <td className="max-w-[18rem] px-3 py-2">
                        <span className="line-clamp-2 text-ink">{r.line.title}</span>
                        <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-sm text-ink-3">
                          {formatDate(r.line.date, { year: false })}, {r.line.show ?? "Unassigned show"}
                          <Pills r={r} />
                        </span>
                      </td>
                      <td className="px-3 py-2">
                        <OwnerSelect r={r} ws={workspace} label={`Owner of order ${r.line.orderId}`} />
                      </td>
                      <td className="px-3 py-2 text-right">
                        <MoneyValue cents={r.gross} />
                      </td>
                      <td className="px-3 py-2 text-right">
                        <span className="inline-flex flex-col items-end gap-1">
                          <MoneyValue cents={r.fees.total} deduction tone="ink-2" estimated={r.feeSource === "estimated"} estimatedNote={workspace.settings.feeModel.label} />
                          {r.feeSource === "estimated" ? <Pill kind="estimated" /> : r.feeSource === "file" ? <Pill kind="file" /> : null}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-right">
                        <MoneyValue cents={r.refund} deduction />
                      </td>
                      <td className="px-3 py-2 text-right">
                        <MoneyValue cents={r.netAfterFees} />
                      </td>
                      <td className="px-3 py-2 text-right">
                        <CostInput r={r} label={`Item cost for order ${r.line.orderId}`} />
                      </td>
                      <td className="px-3 py-2 text-right">
                        <ProfitCell r={r} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile stacked rows */}
          <ul className="flex flex-col gap-2 md:hidden">
            {rows.map((r) => {
              const sel = selected.has(r.line.id);
              return (
                <li
                  key={r.line.id}
                  className={cn(
                    "rounded-md border border-line bg-surface px-4 py-3",
                    sel && "border-ink",
                    needsReview(r) && "border-l-[3px] border-l-warning",
                  )}
                >
                  <div className="flex items-start gap-3">
                    <input type="checkbox" aria-label={`Select order ${r.line.orderId}`} checked={sel} onChange={() => toggle(r.line.id)} className="mt-1 size-5 accent-ink" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <span className="line-clamp-2 text-base text-ink">{r.line.title}</span>
                        <MoneyValue cents={r.gross} className="type-dense text-base" />
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-sm text-ink-3">
                        <span className="order-id">{r.line.orderId}</span>
                        <span>{formatDate(r.line.date, { year: false })}</span>
                        <Pills r={r} />
                        {r.feeSource === "estimated" ? <Pill kind="estimated" /> : null}
                      </div>
                      <details className="mt-2">
                        <summary className="touch-target flex h-8 cursor-pointer items-center text-sm type-label text-ink">Details</summary>
                        <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 text-table">
                          <dt className="text-ink-2">Show</dt>
                          <dd className="text-right">{r.line.show ?? "Unassigned show"}</dd>
                          <dt className="text-ink-2">Fees</dt>
                          <dd className="text-right">
                            <MoneyValue cents={r.fees.total} deduction tone="ink-2" estimated={r.feeSource === "estimated"} />
                          </dd>
                          <dt className="text-ink-2">Refund</dt>
                          <dd className="text-right">
                            <MoneyValue cents={r.refund} deduction />
                          </dd>
                          <dt className="text-ink-2">Net</dt>
                          <dd className="text-right">
                            <MoneyValue cents={r.netAfterFees} />
                          </dd>
                          {r.owner !== SELF_OWNER ? (
                            <>
                              <dt className="text-ink-2">{ownerName(r.owner)}</dt>
                              <dd className="text-right">
                                <MoneyValue cents={r.consignorShare} tone="consignor" />
                              </dd>
                            </>
                          ) : null}
                          <dt className="text-ink-2">Your profit</dt>
                          <dd className="text-right">
                            <ProfitCell r={r} />
                          </dd>
                        </dl>
                        <div className="mt-3 grid grid-cols-[1fr_auto] items-end gap-3">
                          <div className="flex flex-col gap-1">
                            <span className="text-sm type-label">Owner</span>
                            <OwnerSelect r={r} ws={workspace} label={`Owner of order ${r.line.orderId}`} />
                          </div>
                          <div className="flex flex-col gap-1">
                            <span className="text-sm type-label">Item cost</span>
                            <CostInput r={r} label={`Item cost for order ${r.line.orderId}`} />
                          </div>
                        </div>
                      </details>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </>
  );
}

export function SalesScreen() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SalesInner />
    </Suspense>
  );
}
