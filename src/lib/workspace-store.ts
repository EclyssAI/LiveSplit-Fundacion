"use client";
/**
 * The ONLY way UI components read or change financial data.
 * - workspace: persisted to localStorage, validated with Zod on load
 * - ledger: computeLedger(workspace), cached per workspace object — never compute money in components
 * - actions: thin wrappers over pure functions in src/core/workspace.ts returning
 *   { ok: true, value } or { ok: false, error } with a user-readable message.
 *
 * Implemented as an external store (useSyncExternalStore): server render and hydration see an
 * empty, not-ready workspace; the browser copy is loaded on first subscription.
 */
import { useSyncExternalStore } from "react";
import {
  addConsignor,
  addExpense,
  changeRule,
  closeConsignorStatement,
  StatementBlockedError,
  statementsFor,
  type ConsignorStatements,
  commitImport,
  computeLedger,
  createWorkspace,
  CsvInputError,
  MappingError,
  previewImport,
  recordPayout,
  removeConsignor,
  removeExpense,
  removeImport,
  removePayout,
  setCost,
  setOwner,
  updateConsignor,
  updateSettings,
  type ColumnMapping,
  type ImportOutcome,
  type ImportPreview,
  type Ledger,
  type Workspace,
} from "@/core";
import { buildDemoWorkspace, DEMO_FILES } from "@/core/demo";
import { track } from "./analytics";
import { clearWorkspace, loadWorkspace, saveWorkspace } from "./storage";

export type Result<T = undefined> = { ok: true; value: T } | { ok: false; error: string };

export interface WorkspaceSnapshot {
  ready: boolean;
  workspace: Workspace;
  isDemo: boolean;
  storageWarning: string | null;
}

const DEMO_FLAG = "livesplit.demo";
const MAX_UPLOAD = 5 * 1024 * 1024;

const SERVER_SNAPSHOT: WorkspaceSnapshot = { ready: false, workspace: createWorkspace(), isDemo: false, storageWarning: null };
let snapshot: WorkspaceSnapshot = SERVER_SNAPSHOT;
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

function ensureLoaded() {
  if (snapshot.ready || typeof window === "undefined") return;
  const { workspace, discarded } = loadWorkspace();
  let isDemo = false;
  try {
    isDemo = localStorage.getItem(DEMO_FLAG) === "1";
  } catch {
    /* ignore */
  }
  snapshot = {
    ready: true,
    workspace,
    isDemo,
    storageWarning: discarded ? "We couldn't read your saved data, so we started fresh." : null,
  };
}

function setWorkspace(workspace: Workspace, extra: Partial<WorkspaceSnapshot> = {}) {
  ensureLoaded();
  const saved = saveWorkspace(workspace);
  snapshot = { ...snapshot, ...extra, workspace, storageWarning: saved.ok ? null : (saved.error ?? null) };
  emit();
}

let storageListening = false;
/** Another tab saved the workspace → adopt it (audit T-M2: tabs used to overwrite each other). */
function onStorage(e: StorageEvent) {
  if (e.key !== null && e.key !== "livesplit.workspace.v1" && e.key !== DEMO_FLAG) return;
  const { workspace } = loadWorkspace();
  let isDemo = false;
  try {
    isDemo = localStorage.getItem(DEMO_FLAG) === "1";
  } catch {
    /* ignore */
  }
  snapshot = { ...snapshot, ready: true, workspace, isDemo };
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!storageListening && typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
    storageListening = true;
  }
  if (!snapshot.ready) {
    ensureLoaded();
    queueMicrotask(emit);
  }
  return () => listeners.delete(listener);
}

const getSnapshot = () => snapshot;
const getServerSnapshot = () => SERVER_SNAPSHOT;

const ledgerCache = new WeakMap<Workspace, Ledger>();
export function ledgerFor(ws: Workspace): Ledger {
  let l = ledgerCache.get(ws);
  if (!l) {
    l = computeLedger(ws);
    ledgerCache.set(ws, l);
  }
  return l;
}

const ok = <T>(value: T): Result<T> => ({ ok: true, value });
function fail(e: unknown): { ok: false; error: string } {
  if (e instanceof MappingError) return { ok: false, error: e.problems.join(" ") };
  if (e instanceof CsvInputError || e instanceof Error) return { ok: false, error: e.message };
  return { ok: false, error: "Something went wrong. Please try again." };
}

/** Generic mutation; all named actions use it. */
export function apply(fn: (ws: Workspace) => Workspace): Result {
  try {
    ensureLoaded();
    setWorkspace(fn(snapshot.workspace));
    return ok(undefined);
  } catch (e) {
    return fail(e);
  }
}

async function fetchText(url: string): Promise<string> {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error("Couldn't load the sample file.");
  return res.text();
}

export async function startDemo(): Promise<Result> {
  try {
    const [w46, w47] = await Promise.all([fetchText(DEMO_FILES.week46.url), fetchText(DEMO_FILES.week47.url)]);
    const ws = buildDemoWorkspace(w46, w47);
    try {
      localStorage.setItem(DEMO_FLAG, "1");
    } catch {
      /* ignore */
    }
    setWorkspace(ws, { isDemo: true });
    track("demo_started");
    return ok(undefined);
  } catch (e) {
    return fail(e);
  }
}

export async function loadSample(key: keyof typeof DEMO_FILES): Promise<Result<ImportPreview>> {
  try {
    const f = DEMO_FILES[key];
    const pv = previewImport(f.name, await fetchText(f.url));
    track("sample_loaded", { sample: key });
    return ok(pv);
  } catch (e) {
    return fail(e);
  }
}

export async function previewFile(file: File): Promise<Result<ImportPreview>> {
  try {
    if (file.size > MAX_UPLOAD) throw new CsvInputError("This file is larger than 5 MB. Export a shorter date range and try again.");
    if (!/\.(csv|txt)$/i.test(file.name)) {
      throw new CsvInputError("Please upload a .csv file. In Excel or Google Sheets use File → Download → CSV.");
    }
    const pv = previewImport(file.name.slice(0, 200), await file.text());
    track("csv_uploaded", { columns: pv.parsed.headers.length, rows: pv.parsed.rows.length });
    return ok(pv);
  } catch (e) {
    return fail(e);
  }
}

export function commit(preview: ImportPreview, mapping: ColumnMapping): Result<ImportOutcome> {
  try {
    ensureLoaded();
    const out = commitImport(snapshot.workspace, preview, mapping);
    // A bundled sample file turns the workspace into sample data, so the banner shows and a later
    // real upload asks to start clean instead of mixing (re-audit N1).
    const sample = /^synthetic-/.test(preview.fileName);
    if (sample) {
      try {
        localStorage.setItem(DEMO_FLAG, "1");
      } catch {
        /* ignore */
      }
    }
    setWorkspace(out.workspace, sample ? { isDemo: true } : {});
    track("mapping_confirmed", { accepted: out.batch.accepted, duplicates: out.batch.duplicates, rejected: out.batch.rejected });
    return ok(out);
  } catch (e) {
    return fail(e);
  }
}

/**
 * Dry run: what committing this preview with this mapping WOULD do (counts + row issues),
 * without changing anything. Use it to show errors before the user confirms.
 */
export function previewCommit(preview: ImportPreview, mapping: ColumnMapping): Result<ImportOutcome> {
  try {
    ensureLoaded();
    return ok(commitImport(snapshot.workspace, preview, mapping));
  } catch (e) {
    return fail(e);
  }
}

/** Account sync (ShowSplit Pro): read the local workspace / adopt one loaded from the account (already validated server-side). */
export function currentWorkspace(): Workspace {
  ensureLoaded();
  return snapshot.workspace;
}
export function replaceWorkspace(ws: Workspace): void {
  try {
    localStorage.removeItem(DEMO_FLAG);
  } catch {
    /* ignore */
  }
  setWorkspace(ws, { isDemo: false });
}

export const SHOP_NAME_KEY = "livesplit.shopName";

export function resetWorkspace(): void {
  clearWorkspace();
  try {
    localStorage.removeItem(SHOP_NAME_KEY);
    localStorage.removeItem(DEMO_FLAG);
  } catch {
    /* ignore */
  }
  setWorkspace(createWorkspace(), { isDemo: false });
}

export const actions = {
  removeImport: (id: string) => apply((w) => removeImport(w, id)),
  addConsignor: (input: Parameters<typeof addConsignor>[1]) => apply((w) => addConsignor(w, input)),
  updateConsignor: (id: string, patch: Parameters<typeof updateConsignor>[2]) => {
    const r = apply((w) => updateConsignor(w, id, patch));
    if (r.ok && patch.rule) track("split_rule_changed", { bps: patch.rule.consignorBps, base: patch.rule.base });
    return r;
  },
  removeConsignor: (id: string) => apply((w) => removeConsignor(w, id)),
  setOwner: (lineIds: string[], owner: string | null) => apply((w) => setOwner(w, lineIds, owner)),
  setCost: (lineIds: string[], cents: number | null) => apply((w) => setCost(w, lineIds, cents)),
  addExpense: (input: Parameters<typeof addExpense>[1]) => apply((w) => addExpense(w, input)),
  removeExpense: (id: string) => apply((w) => removeExpense(w, id)),
  recordPayout: (input: Parameters<typeof recordPayout>[1]) => apply((w) => recordPayout(w, input)),
  removePayout: (id: string) => apply((w) => removePayout(w, id)),
  updateSettings: (patch: Parameters<typeof updateSettings>[1]) => apply((w) => updateSettings(w, patch)),
  /** New rule VERSION (never edits old ones). Refused if it would start inside a closed period. */
  changeRule: (consignorId: string, input: Parameters<typeof changeRule>[2]) => {
    const r = apply((w) => changeRule(w, consignorId, input));
    if (r.ok) track("split_rule_changed", { bps: input.rule.consignorBps, base: input.rule.base });
    return r;
  },
  /** Close the draft statement through periodEnd. Fails with the blocker list while data is missing. */
  closeStatement: (consignorId: string, periodEnd: string, opts: { acknowledgeEstimatedFees?: boolean; acknowledgeWarnings?: boolean } = {}): Result => {
    try {
      ensureLoaded();
      setWorkspace(closeConsignorStatement(snapshot.workspace, consignorId, periodEnd, opts));
      track("statement_closed");
      return ok(undefined);
    } catch (e) {
      if (e instanceof StatementBlockedError) return { ok: false, error: `${e.message} ${e.blockers.map((b) => b.message).join(" ")}` };
      return fail(e);
    }
  },
};

/** Statements (closed history + current draft) for one consignor, from the current workspace. */
export function statementsOf(ws: Workspace, ledger: Ledger, consignorId: string, periodEnd?: string | null): ConsignorStatements {
  return statementsFor(ws, ledger, consignorId, periodEnd);
}

/** React hook: current snapshot + memoised ledger. */
export function useWorkspace(): WorkspaceSnapshot & { ledger: Ledger } {
  const s = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return { ...s, ledger: ledgerFor(s.workspace) };
}
