"use client";
/**
 * Loads the synthetic sample files and runs them through the real engine for the landing page.
 * Everything here is a LOCAL copy: the visitor's own workspace (workspace-store) is never touched.
 * No money is computed here; numbers come from computeLedger.
 */
import { useEffect, useState } from "react";
import {
  addDays,
  buildDemoWorkspace,
  closedView,
  closeStatement,
  commitImport,
  computeLedger,
  DEMO_FILES,
  draftView,
  parseCsvText,
  previewImport,
  statementsFor,
  type ConsignorResult,
  type Ledger,
  type ParsedCsv,
  type StatementView,
  type Workspace,
} from "@/core";

export interface LandingSample {
  /** Raw week-46 file, parsed only to show an excerpt of the original columns. */
  raw: ParsedCsv;
  /** Demo workspace built from week 46 (same as /app?demo=1 starts with). */
  workspace: Workspace;
  ledger: Ledger;
  /** Marcus's statement after next week's file (week 47) brings in a late refund. */
  statement: ConsignorResult | null;
  /** Ledger after week 47, used for the statement's period label. */
  statementLedger: Ledger;
  /**
   * Marcus's statement #2 as a weekly statement: opening balance from closed + paid #1, week-47 entries
   * (including the late refund for a week-46 sale), the payment recorded against #1, closing balance.
   * Closed by the real engine on the local copy; falls back to the draft view if it can't be closed.
   */
  statement2: StatementView | null;
}

export type SampleState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; sample: LandingSample };

let cache: Promise<LandingSample> | null = null;

async function fetchText(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Couldn't load ${url} (HTTP ${res.status}).`);
  return res.text();
}

async function load(): Promise<LandingSample> {
  const [w46, w47] = await Promise.all([fetchText(DEMO_FILES.week46.url), fetchText(DEMO_FILES.week47.url)]);
  const workspace = buildDemoWorkspace(w46);
  const ledger = computeLedger(workspace);
  const pv = previewImport(DEMO_FILES.week47.name, w47);
  const after = commitImport(workspace, pv, pv.detected.mapping).workspace;
  const statementLedger = computeLedger(after);
  const marcus = workspace.consignors[0];
  const statement = statementLedger.consignors.find((c) => c.consignor.id === marcus?.id) ?? null;
  let statement2: StatementView | null = null;
  if (marcus) {
    const st = statementsFor(after, statementLedger, marcus.id);
    const end = st.draft.periodEnd;
    try {
      if (!end) throw new Error("no period end");
      const closedWs = closeStatement(after, statementLedger, marcus.id, end, { now: `${addDays(end, 1)}T09:00:00.000Z` });
      statement2 = closedView(statementsFor(closedWs, computeLedger(closedWs), marcus.id), st.draft.number);
    } catch {
      statement2 = draftView(st);
    }
  }
  return { raw: parseCsvText(w46), workspace, ledger, statement, statementLedger, statement2 };
}

export function loadLandingSample(): Promise<LandingSample> {
  if (!cache) {
    cache = load().catch((err: unknown) => {
      cache = null;
      throw err;
    });
  }
  return cache;
}

export function useLandingSample(): SampleState {
  const [state, setState] = useState<SampleState>({ status: "loading" });
  useEffect(() => {
    let alive = true;
    loadLandingSample().then(
      (sample) => {
        if (alive) setState({ status: "ready", sample });
      },
      (err: unknown) => {
        if (alive) setState({ status: "error", message: err instanceof Error ? err.message : "Couldn't load the sample file." });
      },
    );
    return () => {
      alive = false;
    };
  }, []);
  return state;
}
