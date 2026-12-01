"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState, type FormEvent } from "react";
import { addDays, closedView, SELF_OWNER, statementViewToCsv, suggestConsignorTags, type SplitBase } from "@/core";
import { AffixInput, Button, ButtonLink, Dialog, Field, Input, MoneyValue, Pill, Select, useToast } from "@/components/ui";
import { track } from "@/lib/analytics";
import { actions, statementsOf, useWorkspace } from "@/lib/workspace-store";
import { EmptyState, PageHeader, PageSkeleton, Panel } from "./AppShell";
import { downloadBlob } from "./download";
import { formatDate, plural, todayIso } from "./format";
import { BalanceValue, BASE_OPTIONS, ruleSentence, ruleShort } from "./shared";
import { LoopSummary } from "./statement-ui";
import { downloadStatementPdf } from "./StatementHistory";

function AddConsignorForm({ initialTag = "", focusOnMount = false }: { initialTag?: string; focusOnMount?: boolean }) {
  const toast = useToast();
  const nameRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [tag, setTag] = useState(initialTag);

  useEffect(() => {
    if (!focusOnMount) return;
    nameRef.current?.scrollIntoView({ block: "center" });
    nameRef.current?.focus();
  }, [focusOnMount]);
  const [pct, setPct] = useState("70");
  const [base, setBase] = useState<SplitBase>("after_fees");
  const [error, setError] = useState<string | null>(null);
  const [pctError, setPctError] = useState<string | null>(null);

  function submit(e: FormEvent) {
    e.preventDefault();
    const m = /^(\d{1,3})(?:\.(\d{1,2}))?$/.exec(pct.trim());
    const bps = m ? Number(m[1]) * 100 + Number(((m[2] ?? "") + "00").slice(0, 2)) : NaN;
    if (!m || bps > 10_000) {
      setPctError("Enter a percent from 0 to 100 (up to 2 decimals).");
      return;
    }
    setPctError(null);
    const r = actions.addConsignor({ name, tag, rule: { consignorBps: bps, base } });
    if (!r.ok) {
      setError(r.error);
      return;
    }
    setError(null);
    toast({ message: `Added ${name.trim()}` });
    setName("");
    setTag("");
  }

  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1.4fr_0.8fr_0.7fr_1.2fr_auto] lg:items-start" aria-label="Add consignor">
      <Field label="Name" required error={error}>
        {(ids) => <Input {...ids} ref={nameRef} value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" placeholder="e.g. Jordan P." data-testid="add-consignor-name" />}
      </Field>
      <Field label="Tag" help="Titles with [TAG] auto-assign.">
        {(ids) => <Input {...ids} value={tag} onChange={(e) => setTag(e.target.value)} maxLength={8} placeholder="JP" className="uppercase" autoComplete="off" data-testid="add-consignor-tag" />}
      </Field>
      <Field label="Consignor %" error={pctError}>
        {(ids) => <AffixInput {...ids} suffix="%" value={pct} onChange={(e) => setPct(e.target.value)} />}
      </Field>
      <Field label="Split on">
        {(ids) => (
          <Select {...ids} value={base} onChange={(e) => setBase(e.target.value as SplitBase)}>
            {BASE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <div className="flex lg:pt-[26px]">
        <Button type="submit" variant="primary" className="w-full sm:w-auto">
          Add consignor
        </Button>
      </div>
    </form>
  );
}

export function ConsignorsScreen() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ConsignorsInner />
    </Suspense>
  );
}

function ConsignorsInner() {
  const params = useSearchParams();
  const { ready, workspace, ledger } = useWorkspace();
  const toast = useToast();
  const [prefill, setPrefill] = useState(() => ({ tag: params.get("tag") ?? "", n: params.get("tag") ? 1 : 0 }));
  const [removing, setRemoving] = useState<{ id: string; name: string } | null>(null);
  const [exporting, setExporting] = useState(false);

  if (!ready) return <PageSkeleton />;

  const untagged = ledger.lines.filter((r) => r.owner === SELF_OWNER && r.ownerSource === "default" && !r.excluded).length;
  const suggestions = suggestConsignorTags(workspace);

  // "Export all statements" = the LATEST CLOSED statement of each consignor (audit V2 M3), never the all-weeks ledger.
  const all = ledger.consignors.map((c) => statementsOf(workspace, ledger, c.consignor.id));
  const latest = all.flatMap((st) => (st.closed.length ? [{ st, number: st.closed[st.closed.length - 1]!.number }] : []));
  const without = all.filter((st) => st.closed.length === 0).map((st) => st.consignor.name);

  async function exportAll() {
    if (!latest.length) return;
    setExporting(true);
    try {
      for (const { st, number } of latest) {
        await downloadStatementPdf(st, number);
        track("export_pdf", { kind: "statement_batch" });
        await new Promise((r) => setTimeout(r, 300));
      }
      // One combined CSV: each statement's own block, as the core writer prints it, one after another.
      const csv = latest.map(({ st, number }) => statementViewToCsv(closedView(st, number))).join("\r\n");
      downloadBlob(csv, `latest-statements-${todayIso()}.csv`, "text/csv;charset=utf-8");
      track("export_csv", { kind: "statement_batch" });
      toast({ message: `${plural(latest.length, "latest statement")} downloaded: one PDF each, plus one combined CSV` });
    } catch (e) {
      toast({ message: `Download failed: ${e instanceof Error ? e.message : "unknown error"}. Your data is unchanged.`, tone: "error" });
    } finally {
      setExporting(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Consignors"
        meta={ledger.consignors.length ? `${plural(ledger.consignors.length, "consignor")}. Splits are changed on each consignor's page, as a dated new version.` : undefined}
        actions={
          ledger.consignors.length ? (
            <div className="flex flex-col items-start gap-1 sm:items-end">
              <Button
                onClick={() => void exportAll()}
                loading={exporting}
                loadingLabel="Downloading…"
                aria-disabled={latest.length === 0 || undefined}
                aria-describedby="export-all-help"
                data-testid="export-all"
              >
                Export latest statements
              </Button>
              <p id="export-all-help" className="max-w-[34rem] text-sm text-ink-3 sm:text-right" data-testid="export-all-help">
                {latest.length === 0
                  ? "Nothing to export yet: no consignor has a closed statement."
                  : `Latest closed statement of each consignor (PDF each + one CSV).${without.length ? ` Skipped, nothing closed yet: ${without.join(", ")}.` : ""}`}
              </p>
            </div>
          ) : null
        }
      />

      {suggestions.length ? (
        <section aria-labelledby="found-tags" className="mb-6 rounded-md border border-consignor/30 bg-consignor-soft px-4 py-4 sm:px-6" data-testid="tag-suggestions">
          <h2 id="found-tags" className="type-heading text-lg">
            Consignor tags found in your item titles
          </h2>
          <ul className="mt-3 flex flex-col gap-2">
            {suggestions.map((t) => (
              <li key={t.tag} className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-base">
                  Found <span className="type-label">[{t.tag}]</span> on {plural(t.lines, "item")}.
                </p>
                <Button size="sm" onClick={() => setPrefill((p) => ({ tag: t.tag, n: p.n + 1 }))} data-testid={`suggest-${t.tag}`}>
                  Add consignor for [{t.tag}]
                </Button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {ledger.consignors.length === 0 ? (
        <EmptyState
          message={
            suggestions.length
              ? "No consignors yet. Add one for each tag above, and their items are assigned automatically."
              : "No consignors yet. Add one, or tag listings with [TAG] and we'll find them."
          }
        />
      ) : (
        <ul className="flex flex-col gap-4">
          {ledger.consignors.map((c) => {
            const st = statementsOf(workspace, ledger, c.consignor.id);
            const closedThrough = st.closed[st.closed.length - 1]?.periodEnd ?? null;
            return (
            <li key={c.consignor.id} data-testid="consignor-row" className="rounded-md border border-line bg-surface">
              <div className="grid gap-4 px-4 py-4 sm:px-6 md:grid-cols-[1fr_auto] md:items-start">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="type-heading text-xl">
                      <Link href={`/app/consignors/${c.consignor.id}`} className="underline-offset-4 hover:underline">
                        {c.consignor.name}
                      </Link>
                    </h2>
                    {c.consignor.tag ? <Pill kind="consignor">[{c.consignor.tag}]</Pill> : null}
                  </div>
                  <p className="mt-0.5 text-base text-ink-2">
                    {ruleShort(c.consignor)}, {plural(c.itemsSold, "item")} sold
                  </p>
                  <div className="mt-2">
                    <LoopSummary st={st} showNotFinal={c.linesMissingCost === 0} />
                  </div>
                </div>
                <dl className="grid grid-cols-3 gap-x-6 gap-y-1 text-right md:min-w-[26rem]">
                  <div>
                    <dt className="text-sm text-ink-2">Owed</dt>
                    <dd>
                      <MoneyValue cents={c.owed} tone="consignor" size="lg" animate data-testid="consignor-owed" />
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm text-ink-2">Paid</dt>
                    <dd>
                      <MoneyValue cents={c.paid} size="lg" />
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm text-ink-2">Balance</dt>
                    <dd>
                      <MoneyValue cents={c.balance} tone="consignor" size="lg" animate data-testid="consignor-balance" />
                    </dd>
                  </div>
                  {c.balance < 0 || c.clawbacks > 0 || c.linesMissingCost > 0 ? (
                    <div className="col-span-3 flex flex-wrap justify-end gap-2 pt-1">
                      {c.linesMissingCost > 0 ? (
                        <Pill kind="incomplete" data-testid="consignor-not-final">
                          Not final: {c.linesMissingCost} need cost
                        </Pill>
                      ) : null}
                      {c.clawbacks > 0 ? (
                        <Pill kind="refund">
                          Late refunds: <MoneyValue cents={c.clawbacks} deduction tone="negative" />
                        </Pill>
                      ) : null}
                      {c.balance < 0 ? <BalanceValue cents={c.balance} size="inherit" /> : null}
                    </div>
                  ) : null}
                </dl>
              </div>
              <div className="flex flex-col gap-1 border-t border-line px-4 py-3 sm:px-6" data-testid="split-readonly">
                <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-base">
                  <span>
                    <span className="type-label">Split {ruleShort(c.consignor)}</span>
                    <span className="text-ink-2">
                      {" "}
                      · {plural(c.consignor.rules.length, "version")}
                    </span>
                  </span>
                  <Link
                    href={`/app/consignors/${c.consignor.id}#split`}
                    className="touch-target type-label text-ink underline underline-offset-4"
                    data-testid="split-change"
                    aria-label={`Change ${c.consignor.name}'s split`}
                  >
                    Change <span aria-hidden>→</span>
                  </Link>
                </p>
                <p className="text-sm text-ink-2">{ruleSentence(c.consignor)}</p>
                <p className="text-sm text-ink-3" data-testid="split-applies">
                  {closedThrough
                    ? `A new version can start on ${formatDate(addDays(closedThrough, 1))} or later. Closed statements don't change.`
                    : "No statement is closed yet, so a new version can start from any date. Closed statements don't change."}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 sm:px-6">
                <ButtonLink href={`/app/consignors/${c.consignor.id}`} variant="secondary" size="sm">
                  Open statement
                </ButtonLink>
                <Button size="sm" variant="quiet" onClick={() => setRemoving({ id: c.consignor.id, name: c.consignor.name })}>
                  Remove consignor
                </Button>
              </div>
            </li>
            );
          })}
        </ul>
      )}

      {untagged > 0 ? (
        <p className="mt-4 text-base text-ink-2">
          <Link href={`/app/sales?owner=${SELF_OWNER}`} className="type-label text-ink underline underline-offset-4">
            Untagged items: {untagged}
          </Link>{" "}
          are counted as yours. Assign any that belong to a consignor.
        </p>
      ) : null}

      <Panel className="mt-8" title="Add consignor" id="add">
        <AddConsignorForm key={prefill.n} initialTag={prefill.tag} focusOnMount={prefill.n > 0} />
      </Panel>

      <Dialog
        open={!!removing}
        onClose={() => setRemoving(null)}
        title="Remove this consignor?"
        description={
          removing
            ? `${removing.name}, their recorded payouts and any owner settings pointing to them will be removed. Their items count as yours again.`
            : ""
        }
        actions={
          <>
            <Button onClick={() => setRemoving(null)}>Keep consignor</Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (!removing) return;
                const r = actions.removeConsignor(removing.id);
                toast(r.ok ? { message: `Removed ${removing.name}` } : { message: r.error, tone: "error" });
                setRemoving(null);
              }}
            >
              Remove consignor
            </Button>
          </>
        }
      />
    </>
  );
}
