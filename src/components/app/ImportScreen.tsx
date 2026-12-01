"use client";
import { DEMO_NOTICE, PUBLIC_DEMO } from "@/lib/brand";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import {
  CANONICAL_FIELDS,
  centsToDecimalString,
  previewImport,
  FIELD_LABELS,
  REQUIRED_FIELDS,
  validateMapping,
  type CanonicalField,
  type ColumnMapping,
  type ImportOutcome,
  suggestConsignorTags,
  type ImportPreview,
  type Issue,
  type Workspace,
} from "@/core";
import { Button, ButtonLink, cn, Dialog, Pill, Select, useToast } from "@/components/ui";
import { track } from "@/lib/analytics";
import { actions, commit, ledgerFor, loadSample, previewCommit, previewFile, resetWorkspace, useWorkspace } from "@/lib/workspace-store";
import { StartOwnDataDialog } from "./StartOwnData";
import { PageHeader, PageSkeleton, Panel } from "./AppShell";
import { formatDate, plural } from "./format";

type SampleKey = "week46" | "week47" | "spreadsheet" | "broken";
const SAMPLES: { key: SampleKey; label: string; note: string }[] = [
  { key: "week46", label: "Week 46 report", note: "Whatnot weekly orders, Nov 9 – 15" },
  { key: "week47", label: "Week 47 report", note: "Next week's report, with a late refund" },
  { key: "spreadsheet", label: "Seller spreadsheet", note: "Hand-made columns, no fees" },
  { key: "broken", label: "File with broken rows", note: "See how row errors read" },
];

/** Edge-case samples (Import page only): files that show how unusual or unsupported exports are handled. */
type EdgeKey = "w48" | "ledger" | "api";
const EDGE_SAMPLES: { key: EdgeKey; file: string; label: string; note: string }[] = [
  { key: "w48", file: "synthetic-whatnot-weekly-orders-2026-w48-edge-cases.csv", label: "Week 48 edge cases", note: "Repeated row, refund appeal, a tip in CAD" },
  { key: "ledger", file: "synthetic-whatnot-ledger-export.csv", label: "Ledger export", note: "Net amounts only, no fees" },
  { key: "api", file: "synthetic-whatnot-api-financial-report.csv", label: "Seller API report", note: "Fee columns named differently" },
];

/** Rows in other currencies are kept out of every total; shown as "CAD 7.00", never as dollars. */
function Segregated({ batch }: { batch: ImportOutcome["batch"] }) {
  const seg = batch.segregated ?? [];
  if (!seg.length) return null;
  return (
    <p className="text-base text-ink-2" data-testid="segregated-currencies">
      <span className="type-label text-ink">Set aside, not added to any total: </span>
      {seg.map((x, i) => (
        <span key={x.currency} className="tnum">
          {i ? "; " : ""}
          {plural(x.rows, "row")} in {x.currency}
          {x.net !== null ? ` (${x.currency} ${centsToDecimalString(x.net)})` : ""}
        </span>
      ))}
      . Only USD rows are summed.
    </p>
  );
}

function Facts({ batch, matched, future, testId }: { batch: ImportOutcome["batch"]; matched: number; future: boolean; testId?: string }) {
  const segRows = (batch.segregated ?? []).reduce((a, x) => a + x.rows, 0);
  const items: [string, number][] = [
    [future ? "New sales" : "Sales accepted", batch.accepted],
    ["Refund / tip rows", batch.adjustments],
    ["Refunds matched", matched],
    ["Duplicates skipped", batch.duplicates],
    ["Rejected", batch.rejected],
  ];
  if (segRows) items.push(["Other currency", segRows]);
  return (
    <dl className={cn("grid grid-cols-2 gap-x-6 gap-y-3", segRows ? "sm:grid-cols-6" : "sm:grid-cols-5")} data-testid={testId}>
      {items.map(([k, v]) => (
        <div key={k} className="flex flex-col">
          <dt className="text-sm text-ink-2">{k}</dt>
          <dd className={cn("text-2xl type-figure-lg", k === "Rejected" && v > 0 ? "text-negative" : "text-ink")}>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

const SPREADSHEET_EXT = /\.(xlsx|xls|numbers|ods)$/i;

/** Display copy fix: the engine says "1 row in CAD were set aside"; read it as "1 row … was". */
function issueText(i: Issue): string {
  return i.code === "currency_unsupported" ? i.message.replace(/^1 row in (\S+) were /, "1 row in $1 was ") : i.message;
}

/** Where the supported file lives in Seller Hub (shown when a file is rejected). */
function WhereToFind({ open = false }: { open?: boolean }) {
  return (
    <details className="rounded-sm border border-line bg-surface px-4 py-3" open={open || undefined} data-testid="where-weekly-report">
      <summary className="cursor-pointer type-label text-ink">Where do I find the Weekly Orders Report?</summary>
      <ol className="mt-2 flex list-decimal flex-col gap-1 pl-5 text-base text-ink-2">
        <li>Open Seller Hub on whatnot.com and go to Financials.</li>
        <li>Open Statements.</li>
        <li>Download the weekly orders report for the week you want (CSV).</li>
        <li>Drop that file here. One week per file; weeks you already imported are skipped.</li>
      </ol>
    </details>
  );
}

function IssueList({ issues, testId }: { issues: Issue[]; testId?: string }) {
  const errors = issues.filter((i) => i.severity === "error");
  const warnings = issues.filter((i) => i.severity === "warning");
  const info = issues.filter((i) => i.severity === "info");
  if (!issues.length) return <p className="text-base text-ink-2" data-testid={testId}>Nothing to review. Every row was read cleanly.</p>;
  const group = (title: string, list: Issue[], kind: "error" | "review" | "neutral", word: string) =>
    list.length ? (
      <div>
        <h3 className="mb-2 text-sm type-label text-ink-2">
          {title} ({list.length})
        </h3>
        <ul className="flex flex-col divide-y divide-line rounded-sm border border-line">
          {list.map((i, idx) => (
            <li key={`${i.code}-${i.row ?? idx}-${idx}`} className={cn("flex items-start gap-3 px-3 py-2.5 text-table", kind === "error" && "border-l-[3px] border-l-negative", kind === "review" && "border-l-[3px] border-l-warning")}>
              <Pill kind={kind} className="mt-[-1px] hidden sm:inline-flex" plain={kind === "neutral"}>
                {word}
              </Pill>
              <span className="text-ink">{issueText(i)}</span>
            </li>
          ))}
        </ul>
      </div>
    ) : null;
  return (
    <div className="flex flex-col gap-5" data-testid={testId}>
      {group("Rejected rows", errors, "error", "Not imported")}
      {group("Check these rows", warnings, "review", "Needs review")}
      {info.length > 8 ? (
        <details>
          <summary className="cursor-pointer text-sm type-label text-ink-2">Info ({info.length})</summary>
          <div className="mt-2">{group("Info", info, "neutral", "Info")}</div>
        </details>
      ) : (
        group("Info", info, "neutral", "Info")
      )}
    </div>
  );
}

function MappingEditor({
  preview,
  mapping,
  onChange,
}: {
  preview: ImportPreview;
  mapping: ColumnMapping;
  onChange: (m: ColumnMapping) => void;
}) {
  const headers = preview.parsed.headers;
  const first = preview.parsed.rows[0];
  const detected = preview.detected.mapping;
  const primary = CANONICAL_FIELDS.filter((f) => mapping[f] || REQUIRED_FIELDS.includes(f));
  const rest = CANONICAL_FIELDS.filter((f) => !primary.includes(f));

  const row = (f: CanonicalField) => {
    const header = mapping[f];
    const required = REQUIRED_FIELDS.includes(f);
    const status = header ? (detected[f] === header ? "auto" : "changed") : required ? "pick" : "none";
    return (
      <tr key={f} className="align-middle">
        <th scope="row" className="border-t border-line py-2 pr-3 text-left type-ui">
          <span className="block text-ink">{FIELD_LABELS[f]}</span>
          {required ? <span className="block text-sm text-ink-3">Required</span> : null}
        </th>
        <td className="border-t border-line py-2 pr-3">
          <Select
            aria-label={`File column for ${FIELD_LABELS[f]}`}
            value={header ?? ""}
            onChange={(e) => {
              const next = { ...mapping };
              if (e.target.value) next[f] = e.target.value;
              else delete next[f];
              onChange(next);
            }}
            className="h-9 text-table"
          >
            <option value="">Not in file</option>
            {headers.map((h) => (
              <option key={h} value={h}>
                {h}
              </option>
            ))}
          </Select>
        </td>
        <td className="hidden max-w-[12rem] truncate border-t border-line py-2 pr-3 text-ink-2 tnum md:table-cell">
          {header && first ? first[header] || <span className="text-ink-3">empty</span> : <span className="text-ink-3">—</span>}
        </td>
        <td className="hidden border-t border-line py-2 sm:table-cell">
          {status === "auto" ? (
            <Pill kind="file">Auto-matched</Pill>
          ) : status === "changed" ? (
            <Pill kind="neutral">You picked</Pill>
          ) : status === "pick" ? (
            <Pill kind="review">Pick a column</Pill>
          ) : (
            <Pill kind="neutral" plain>
              Not in file
            </Pill>
          )}
        </td>
      </tr>
    );
  };

  const head = (
    <thead>
      <tr className="text-left text-sm text-ink-2">
        <th scope="col" className="w-[38%] pb-2 type-label sm:w-[28%]">
          Our field
        </th>
        <th scope="col" className="pb-2 type-label">
          Column in your file
        </th>
        <th scope="col" className="hidden pb-2 type-label md:table-cell">
          Row 1 value
        </th>
        <th scope="col" className="hidden pb-2 type-label sm:table-cell">
          Status
        </th>
      </tr>
    </thead>
  );

  return (
    <div className="flex flex-col gap-3">
      <table className="w-full text-table">
        <caption className="sr-only">Column mapping</caption>
        {head}
        <tbody>{primary.map(row)}</tbody>
      </table>
      {rest.length ? (
        <details className="rounded-sm border border-line">
          <summary className="cursor-pointer px-3 py-2 text-sm type-label text-ink-2 hover:text-ink">
            Map more fields ({rest.length} not found in this file)
          </summary>
          <div className="px-3 pb-2">
            <table className="w-full text-table">
              <caption className="sr-only">Unmapped fields</caption>
              {head}
              <tbody>{rest.map(row)}</tbody>
            </table>
          </div>
        </details>
      ) : null}
    </div>
  );
}

function RowsPreview({ preview, mapping }: { preview: ImportPreview; mapping: ColumnMapping }) {
  const fields = CANONICAL_FIELDS.filter((f) => mapping[f]);
  const rows = preview.parsed.rows.slice(0, 5);
  return (
    <div className="overflow-x-auto rounded-sm border border-line">
      <table className="min-w-full text-sm">
        <caption className="sr-only">First {rows.length} rows, mapped columns only</caption>
        <thead className="bg-sunken text-left text-ink-2">
          <tr>
            <th scope="col" className="px-3 py-2 type-label">
              Row
            </th>
            {fields.map((f) => (
              <th key={f} scope="col" className="whitespace-nowrap px-3 py-2 type-label">
                {FIELD_LABELS[f]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-line">
              <td className="px-3 py-2 text-ink-3 tnum">{i + 1}</td>
              {fields.map((f) => (
                <td key={f} className={cn("max-w-[14rem] truncate whitespace-nowrap px-3 py-2 tnum", f === "orderId" && "order-id")}>
                  {r[mapping[f] ?? ""] ?? ""}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function summarise(o: ImportOutcome, matchedRefunds: number, future: boolean): string {
  const b = o.batch;
  if (b.accepted + b.adjustments === 0 && b.duplicates > 0) {
    return future ? "Everything in this file is already imported. 0 new rows would be added." : "This week is already imported. 0 new rows added.";
  }
  const parts = [`${future ? "Will import " : ""}${plural(b.accepted, "sale")}`];
  if (b.adjustments) parts.push(plural(b.adjustments, "refund or tip row", "refund or tip rows"));
  if (b.duplicates) parts.push(`${future ? "skip " : ""}${plural(b.duplicates, "duplicate")}${future ? "" : " skipped"}`);
  if (b.rejected) parts.push(`${future ? "reject " : ""}${plural(b.rejected, "row")}${future ? "" : " rejected"}`);
  const matched = b.adjustments ? ` ${plural(matchedRefunds, "refund")} matched${future ? " to an earlier sale" : ""}.` : "";
  return `${parts.join(", ")}.${matched}`;
}

function countMatchedRefunds(o: ImportOutcome): number {
  return ledgerFor(o.workspace).adjustments.filter((a) => a.adjustment.importId === o.batch.id && a.adjustment.kind === "refund" && a.matchedLineId).length;
}

function TagSuggestions({ workspace }: { workspace: Workspace }) {
  const tags = suggestConsignorTags(workspace);
  if (!tags.length) return null;
  return (
    <div className="mt-6 rounded-sm border border-consignor/30 bg-consignor-soft px-4 py-3" data-testid="tag-suggestions">
      <h3 className="text-base type-label text-ink">Consignor tags found in your item titles</h3>
      <ul className="mt-2 flex flex-wrap gap-x-6 gap-y-2">
        {tags.map((t) => (
          <li key={t.tag} className="text-base">
            Found <span className="type-label">[{t.tag}]</span> on {plural(t.lines, "item")}.{" "}
            <Link href={`/app/consignors?tag=${encodeURIComponent(t.tag)}#add`} className="type-label text-ink underline underline-offset-4">
              Add consignor
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ImportScreen() {
  const { ready, workspace, isDemo } = useWorkspace();
  const toast = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const previewHeading = useRef<HTMLHeadingElement>(null);
  const resultHeading = useRef<HTMLHeadingElement>(null);
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [mapping, setMapping] = useState<ColumnMapping>({});
  const [outcome, setOutcome] = useState<ImportOutcome | null>(null);
  const [commitError, setCommitError] = useState<string | null>(null);
  const [removing, setRemoving] = useState<{ id: string; name: string } | null>(null);
  // Own file chosen while the sample workspace is loaded: ask before clearing it.
  const [pendingOwn, setPendingOwn] = useState<File | "reset" | null>(null);

  const inSample = isDemo && workspace.lines.length > 0;
  const problems = preview ? validateMapping(mapping, preview.parsed.headers) : [];
  // Dry run: exactly what Confirm would do, without applying it.
  const dry = useMemo(() => {
    if (!preview || outcome || !preview.detected.format.supported || validateMapping(mapping, preview.parsed.headers).length) return null;
    const r = previewCommit(preview, mapping);
    return r.ok ? { outcome: r.value, matched: countMatchedRefunds(r.value), error: null } : { outcome: null, matched: 0, error: r.error };
    // workspace is a dependency: duplicates depend on what is already imported
  }, [preview, mapping, outcome, workspace]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (preview && !outcome) previewHeading.current?.focus();
  }, [preview, outcome]);
  useEffect(() => {
    if (outcome) resultHeading.current?.focus();
  }, [outcome]);

  const accept = (pv: ImportPreview) => {
    setPreview(pv);
    setMapping({ ...pv.detected.mapping });
    setOutcome(null);
    setError(null);
    setCommitError(null);
  };

  async function readFile(file: File) {
    setError(null);
    setOutcome(null);
    if (SPREADSHEET_EXT.test(file.name)) {
      const ext = file.name.split(".").pop() ?? "";
      setError(`That's a .${ext} file. Export the report as CSV from Seller Hub, then drop it here.`);
      return;
    }
    setBusy(`Reading ${file.name}…`);
    const r = await previewFile(file);
    setBusy(null);
    if (r.ok) accept(r.value);
    else {
      setPreview(null);
      setError(r.error);
    }
  }

  function chooseOwnFile(files: File[]) {
    const f = files[0];
    if (!f) return;
    setNote(files.length > 1 ? `Import one weekly file at a time. Reading ${f.name} now; add the others after.` : null);
    if (inSample) setPendingOwn(f);
    else void readFile(f);
  }

  async function readSample(key: SampleKey) {
    setError(null);
    setNote(null);
    setBusy("Reading sample file…");
    const r = await loadSample(key);
    setBusy(null);
    if (r.ok) accept(r.value);
    else setError(r.error);
  }

  async function readEdgeSample(key: EdgeKey) {
    const sample = EDGE_SAMPLES.find((x) => x.key === key);
    if (!sample) return;
    setError(null);
    setNote(null);
    setBusy("Reading sample file…");
    try {
      const res = await fetch(`/samples/${sample.file}`, { cache: "no-store" });
      if (!res.ok) throw new Error("Couldn't load the sample file.");
      accept(previewImport(sample.file, await res.text()));
      track("sample_loaded", { sample: key });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load the sample file.");
    } finally {
      setBusy(null);
    }
  }

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDrag(false);
    chooseOwnFile(Array.from(e.dataTransfer.files));
  }

  function confirmImport() {
    if (!preview || problems.length || !preview.detected.format.supported) return;
    const r = commit(preview, mapping);
    if (r.ok) {
      setOutcome(r.value);
      setCommitError(null);
      toast({ message: `Imported ${preview.fileName}` });
    } else setCommitError(r.error);
  }

  if (!ready) return <PageSkeleton />;

  const allAuto = preview ? preview.detected.missingRequired.length === 0 && problems.length === 0 : false;
  const format = preview?.detected.format ?? null;
  const rejected = format ? !format.supported : false;
  const matchedAfter = outcome ? countMatchedRefunds({ ...outcome, workspace }) : 0;
  const dryOutcome = dry?.outcome ?? null;
  const dryMatched = dry?.matched ?? 0;

  return (
    <>
      <PageHeader title="Import" meta="Your Whatnot weekly orders CSV is read in this browser. Buyer columns are dropped." />

      {inSample && (!preview || outcome) ? (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-md border border-line bg-surface px-4 py-3 text-base" data-testid="sample-import-note">
          <Pill kind="sample">Sample data</Pill>
          <p className="min-w-0 basis-full text-ink-2 sm:basis-0 sm:flex-1">The sample files below add to the sample workspace. Your own file starts a clean one.</p>
          <Button size="sm" onClick={() => setPendingOwn("reset")}>
            Start with your own data
          </Button>
        </div>
      ) : null}

      {!preview || outcome ? (
        <section aria-labelledby="drop-title" className="flex flex-col gap-4">
          <h2 id="drop-title" className="sr-only">
            Choose a file
          </h2>
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDrag(true);
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={PUBLIC_DEMO ? (e) => e.preventDefault() : onDrop}
            className={cn(
              "flex min-h-44 flex-col items-center justify-center gap-3 rounded-sm px-6 py-8 text-center transition-colors duration-[var(--motion-fast)]",
              drag ? "border-2 border-solid border-ink bg-sunken shadow-drag" : "border-[1.5px] border-dashed border-line-strong bg-surface",
            )}
          >
            {PUBLIC_DEMO ? (
              <p className="max-w-prose text-base text-ink-2" data-testid="demo-upload-off">
                {DEMO_NOTICE} Use the sample files below.
              </p>
            ) : (
            <>
            <p className="type-heading text-lg text-ink">{drag ? "Release to read the file" : busy ? busy : "Drop your Whatnot weekly orders CSV"}</p>
            <p className="text-sm text-ink-3">One weekly file at a time, CSV up to 5 MB. From Excel or Sheets: File → Download → CSV.</p>
            <input
              ref={inputRef}
              id="file-input"
              type="file"
              accept=".csv,.txt,text/csv"
              className="sr-only"
              tabIndex={-1}
              aria-label="Choose a CSV file"
              data-testid="file-input"
              onChange={(e) => {
                chooseOwnFile(Array.from(e.target.files ?? []));
                e.target.value = "";
              }}
            />
            <Button variant="primary" onClick={() => inputRef.current?.click()} loading={!!busy} loadingLabel="Reading…">
              Choose file
            </Button>
            </>
            )}
            <div aria-live="polite" className="sr-only">
              {busy ?? ""}
            </div>
          </div>
          {note ? <p className="text-base text-ink-2">{note}</p> : null}
          {error ? (
            <p role="alert" className="flex items-start gap-2 rounded-sm border-2 border-negative bg-surface px-4 py-3 text-base text-negative" data-testid="import-error">
              {error}
            </p>
          ) : null}

          <details className="text-base text-ink-2">
            <summary className="cursor-pointer type-label text-ink">Where do I find this file?</summary>
            <p className="mt-2 max-w-[70ch]">
              In Whatnot&rsquo;s Seller Hub on the web, open Financials, then Statements, and download the weekly orders report as CSV. A new one
              is posted every Monday. Import one weekly file at a time; rows you already imported are skipped.
            </p>
          </details>

          <div>
            <h3 className="mb-2 flex items-center gap-2 text-base type-label text-ink">
              Or try a sample file <Pill kind="sample">Sample data</Pill>
            </h3>
            <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
              {SAMPLES.map((s) => (
                <li key={s.key}>
                  <button
                    type="button"
                    data-testid={`sample-${s.key}`}
                    disabled={!!busy}
                    onClick={() => void readSample(s.key)}
                    className="touch-target flex h-full w-full flex-col items-start gap-0.5 rounded-sm border border-line-strong bg-surface px-4 py-3 text-left transition-colors duration-[var(--motion-fast)] hover:bg-sunken disabled:opacity-50"
                  >
                    <span className="type-label text-ink">{s.label}</span>
                    <span className="text-sm text-ink-3">{s.note}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="mb-1 text-base type-label text-ink">Edge-case samples</h3>
            <p className="mb-2 text-sm text-ink-3">How unusual rows and other Whatnot exports are handled. Two of these are refused on purpose.</p>
            <ul className="grid gap-2 sm:grid-cols-3">
              {EDGE_SAMPLES.map((s) => (
                <li key={s.key}>
                  <button
                    type="button"
                    data-testid={`sample-${s.key}`}
                    disabled={!!busy}
                    onClick={() => void readEdgeSample(s.key)}
                    className="touch-target flex h-full w-full flex-col items-start gap-0.5 rounded-sm border border-dashed border-line-strong bg-surface px-4 py-3 text-left transition-colors duration-[var(--motion-fast)] hover:bg-sunken disabled:opacity-50"
                  >
                    <span className="type-label text-ink">{s.label}</span>
                    <span className="text-sm text-ink-3">{s.note}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      {outcome ? (
        <section aria-labelledby="result-title" className="mt-6 rounded-md border border-line bg-surface px-4 py-5 sm:px-6" data-testid="import-result">
          <h2 id="result-title" ref={resultHeading} tabIndex={-1} className="type-heading text-lg text-ink-2 outline-none">
            Imported {outcome.batch.fileName}
          </h2>
          <p className="mt-1 type-heading text-xl text-ink" role="status">
            {summarise(outcome, matchedAfter, false)}
          </p>
          <div className="mt-4 flex flex-col gap-3">
            <Facts batch={outcome.batch} matched={matchedAfter} future={false} />
            <Segregated batch={outcome.batch} />
          </div>
          <TagSuggestions workspace={workspace} />
          <div className="mt-6">
            <h3 className="mb-3 type-heading text-lg">Row issues</h3>
            <IssueList issues={outcome.issues} testId="import-issues" />
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <ButtonLink href="/app" variant="primary">
              See results
            </ButtonLink>
            <ButtonLink href="/app/consignors">Open consignors</ButtonLink>
          </div>
        </section>
      ) : null}

      {preview && !outcome ? (
        <div className="flex flex-col gap-6" data-testid="import-preview">
          <section aria-labelledby="preview-title" className="rounded-md border border-line bg-surface">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-6">
              <h2 id="preview-title" ref={previewHeading} tabIndex={-1} className="min-w-0 break-all type-heading text-lg outline-none">
                {preview.fileName}
              </h2>
              <Button size="sm" variant="quiet" onClick={() => setPreview(null)}>
                Choose another file
              </Button>
            </div>
            <div className="flex flex-col gap-4 px-4 py-4 sm:px-6 sm:py-5" data-testid="dry-run">
              <p className="flex flex-wrap items-center gap-2 text-base text-ink" data-testid="detected-format">
                <span className="type-label">Detected: {format?.label}</span>
                {rejected ? <Pill kind="error">Not supported</Pill> : format?.kind === "spreadsheet" ? <Pill kind="estimated">Columns matched by name</Pill> : <Pill kind="file">Supported</Pill>}
              </p>
              <p className="text-base text-ink-2">
                {plural(preview.parsed.rows.length, "row")}, {plural(preview.parsed.headers.length, "column")}.
                {rejected ? "" : ` ${plural(Object.keys(preview.detected.mapping).length, "column")} matched automatically.`}
              </p>
              {rejected ? (
                <div role="alert" className="flex flex-col gap-1 rounded-sm border-2 border-negative px-4 py-3" data-testid="format-rejected">
                  <p className="type-heading text-lg text-negative">This file can&rsquo;t be imported</p>
                  <p className="max-w-[70ch] text-base text-ink">{format?.note}</p>
                </div>
              ) : null}
              {rejected ? (
                <WhereToFind open />
              ) : format?.kind === "spreadsheet" && format.note ? (
                <p className="max-w-[70ch] text-sm text-ink-2">{format.note}</p>
              ) : null}
              {rejected ? null : dryOutcome ? (
                <>
                  <p className="type-heading text-xl text-ink" data-testid="dry-run-summary">
                    {summarise(dryOutcome, dryMatched, true)}
                  </p>
                  <Facts batch={dryOutcome.batch} matched={dryMatched} future testId="dry-run-facts" />
                  <Segregated batch={dryOutcome.batch} />
                </>
              ) : dry?.error ? (
                <p className="text-base text-negative">{dry.error}</p>
              ) : (
                <p className="text-base text-warning">Match the required columns to see what this file will import.</p>
              )}
              {preview.parsed.errors.length ? (
                <ul className="flex flex-col gap-1 text-base text-warning">
                  {preview.parsed.errors.map((e) => (
                    <li key={e}>{e}</li>
                  ))}
                </ul>
              ) : null}
              {preview.detected.ignoredHeaders.length ? (
                <p className="text-base text-ink-2" data-testid="ignored-columns">
                  <span className="type-label text-ink">Not stored: </span>
                  <span className="break-words">{preview.detected.ignoredHeaders.join(", ")}.</span> Buyer details stay out of your workspace.
                </p>
              ) : null}
              {dryOutcome ? (
                <div>
                  <h3 className="mb-3 type-heading text-lg">Row issues before you confirm</h3>
                  <IssueList issues={dryOutcome.issues} testId="preview-issues" />
                </div>
              ) : null}
            </div>
          </section>

          {rejected ? null : (
          <details className="group rounded-md border border-line bg-surface" open={!allAuto || undefined}>
            <summary className="flex cursor-pointer items-center justify-between gap-3 px-4 py-3 sm:px-6">
              <span className="type-heading text-lg">Match your columns</span>
              <span className="text-sm text-ink-2">
                {allAuto ? `All required columns matched. ${plural(Object.keys(mapping).length, "field")} mapped.` : "Check the highlighted fields"}
              </span>
            </summary>
            <div className="border-t border-line px-4 py-4 sm:px-6">
              <MappingEditor preview={preview} mapping={mapping} onChange={setMapping} />
            </div>
          </details>
          )}

          <Panel title="First rows" id="rows">
            <RowsPreview preview={preview} mapping={mapping} />
          </Panel>

          {/* Sticky confirm bar: above the mobile tab bar, at the viewport bottom on desktop */}
          <div className="sticky bottom-[calc(64px+env(safe-area-inset-bottom))] z-20 flex flex-col gap-3 rounded-md border border-ink bg-surface px-4 py-3 shadow-float sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:bottom-4">
            <div className="min-w-0 text-base">
              {rejected ? (
                <p className="text-ink-2" data-testid="confirm-blocked">
                  Nothing to import from this file. Choose the Weekly Orders Report instead.
                </p>
              ) : problems.length ? (
                <ul className="flex flex-col gap-1 text-negative" role="alert">
                  {problems.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              ) : dryOutcome ? (
                <p className="text-ink">{summarise(dryOutcome, dryMatched, true)}</p>
              ) : null}
              {commitError ? (
                <p role="alert" className="mt-1 text-negative">
                  {commitError}
                </p>
              ) : null}
            </div>
            <div className="flex shrink-0 gap-3">
              {rejected ? (
                <Button variant="primary" onClick={() => setPreview(null)} data-testid="choose-another">
                  Choose another file
                </Button>
              ) : (
                <>
                  <Button onClick={() => setPreview(null)}>Cancel</Button>
                  <Button variant="primary" data-testid="mapping-confirm" aria-disabled={problems.length > 0 || undefined} onClick={confirmImport}>
                    Confirm import
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      ) : null}

      <Panel className="mt-8" title="Imported files" id="history">
        {workspace.imports.length === 0 ? (
          <p className="text-base text-ink-2">No files imported yet.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-line">
            {[...workspace.imports].reverse().map((b) => (
              <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <p className="truncate type-label text-ink">{b.fileName}</p>
                  <p className="text-sm text-ink-3 tnum">
                    {formatDate(b.importedAt.slice(0, 10))}: {b.accepted} accepted, {plural(b.adjustments, "refund/tip row")}, {plural(b.duplicates, "duplicate")} skipped, {b.rejected} rejected
                  </p>
                </div>
                <Button size="sm" onClick={() => setRemoving({ id: b.id, name: b.fileName })}>
                  Remove
                </Button>
              </li>
            ))}
          </ul>
        )}
        {workspace.imports.length ? (
          <p className="mt-4 text-sm text-ink-3">Removing a file removes its rows and any costs or owners you set on them.</p>
        ) : null}
      </Panel>

      <StartOwnDataDialog
        open={pendingOwn !== null}
        onClose={() => setPendingOwn(null)}
        confirmLabel={pendingOwn instanceof File ? "Clear sample data and import" : "Clear sample data"}
        onConfirm={() => {
          const f = pendingOwn;
          setPendingOwn(null);
          resetWorkspace();
          setPreview(null);
          setOutcome(null);
          toast({ message: "Sample data cleared" });
          if (f instanceof File) void readFile(f);
        }}
      />

      <Dialog
        open={!!removing}
        onClose={() => setRemoving(null)}
        title="Remove this import?"
        description={removing ? `${removing.name} and every row from it will be removed from your workspace. Costs and owners you set on those rows are removed too.` : ""}
        actions={
          <>
            <Button onClick={() => setRemoving(null)}>Keep file</Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (!removing) return;
                const r = actions.removeImport(removing.id);
                toast(r.ok ? { message: `Removed ${removing.name}` } : { message: r.error, tone: "error" });
                setRemoving(null);
              }}
            >
              Remove import
            </Button>
          </>
        }
      />
    </>
  );
}
