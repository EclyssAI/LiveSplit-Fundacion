/**
 * Pure workspace operations. Every function returns a NEW workspace; nothing mutates input.
 * The UI keeps one Workspace in state, calls these, and renders computeLedger(ws).
 */
import { parseCsvText, type ParsedCsv } from "./csv";
import { detectMapping, validateMapping, type MappingResult } from "./mapping";
import { isCents, type Cents } from "./money";
import { normalizeRows } from "./normalize";
import { computeLedger } from "./engine";
import { addDays, closeStatement, consignorEntries, entryKey, lastClosedEnd } from "./settlement";
import {
  SELF_OWNER,
  type ColumnMapping,
  type Consignor,
  type Expense,
  type FeeModel,
  type ImportBatch,
  type Issue,
  type OwnerId,
  type Payout,
  type RuleVersion,
  type SplitRule,
  type Workspace,
} from "./types";

/**
 * Default estimate used ONLY when a file has no fee columns. Values reflect Whatnot's US
 * "Standard" tier (under $15k sales in 4 weeks, most categories) after the 2026-09-21 tier change:
 * 8% commission on the post-coupon item price + 2.9% + $0.30 processing on the buyer's total.
 * Sources: docs/research/whatnot-platform-facts.md (W-01..W-06). Editable in Settings; every
 * estimated number is labelled as such in the UI.
 */
export const DEFAULT_FEE_MODEL: FeeModel = {
  commissionBps: 800,
  processingBps: 290,
  processingFixedCents: 30,
  label: "Estimate: Whatnot Standard tier — 8% commission + 2.9% + $0.30 processing per order. Verify against your statement.",
};

export function createWorkspace(): Workspace {
  return {
    version: 1,
    imports: [],
    lines: [],
    adjustments: [],
    settlements: [],
    consignors: [],
    ownerOverrides: {},
    costs: {},
    expenses: [],
    payouts: [],
    settings: { estimateMissingFees: true, feeModel: DEFAULT_FEE_MODEL },
  };
}

let counter = 0;
export function newId(prefix: string): string {
  counter = (counter + 1) % 1_000_000;
  const rnd =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}${counter.toString(36)}${rnd}`;
}

export interface ImportPreview {
  fileName: string;
  parsed: ParsedCsv;
  detected: MappingResult;
}

/** Step 1: parse + detect columns. Throws CsvInputError with a user-readable message. */
export function previewImport(fileName: string, text: string): ImportPreview {
  const parsed = parseCsvText(text);
  return { fileName, parsed, detected: detectMapping(parsed.headers) };
}

export interface ImportOutcome {
  workspace: Workspace;
  batch: ImportBatch;
  issues: Issue[];
}

/** Step 2: commit with a (possibly user-edited) mapping. Duplicates already in the workspace are skipped. */
export function commitImport(ws: Workspace, preview: ImportPreview, mapping: ColumnMapping): ImportOutcome {
  const format = preview.detected.format;
  if (!format.supported) throw new MappingError([format.note]);
  const problems = validateMapping(mapping, preview.parsed.headers);
  if (problems.length) throw new MappingError(problems);
  const importId = newId("imp");
  const out = normalizeRows({
    rows: preview.parsed.rows,
    mapping,
    importId,
    existingIds: new Set([
      ...ws.lines.flatMap((l) => (l.rawId ? [l.id, l.rawId] : [l.id])),
      ...ws.adjustments.flatMap((a) => (a.rawId ? [a.id, a.rawId] : [a.id])),
    ]),
  });
  const batch: ImportBatch = {
    id: importId,
    fileName: preview.fileName,
    importedAt: new Date().toISOString(),
    totalRows: out.stats.totalRows,
    accepted: out.stats.accepted,
    adjustments: out.stats.adjustments,
    duplicates: out.stats.duplicates,
    rejected: out.stats.rejected,
    fileNet: out.stats.fileNet,
    segregated: out.stats.segregated,
    format: format.kind,
    mapping,
  };
  return {
    workspace: {
      ...ws,
      imports: [...ws.imports, batch],
      lines: [...ws.lines, ...out.lines],
      adjustments: [...ws.adjustments, ...out.adjustments],
    },
    batch,
    issues: out.issues,
  };
}

export class MappingError extends Error {
  constructor(public problems: string[]) {
    super(problems.join(" "));
  }
}

export function removeImport(ws: Workspace, importId: string): Workspace {
  const removed = new Set(ws.lines.filter((l) => l.importId === importId).map((l) => l.id));
  const removedAdj = new Set(ws.adjustments.filter((a) => a.importId === importId).map((a) => a.id));
  // Audit V2-M2: sales AND refund/appeal rows of a closed statement keep their file locked.
  const locked = (ws.settlements ?? []).find((s) =>
    s.entries.some((e) => (e.kind === "sale" && e.lineId && removed.has(e.lineId)) || (e.adjustmentId && removedAdj.has(e.adjustmentId))),
  );
  if (locked) {
    throw new Error(`Rows from this file are part of closed statement #${locked.number}, so the file can't be removed. Closed statements never change.`);
  }
  // Re-audit V2 MJ-2: rows can also reach a closed period through a correction (imported after the close).
  // Removing them would post a reversing correction, so any row dated inside a closed period locks the file.
  if ((ws.settlements ?? []).length) {
    const ledger = computeLedger(ws);
    for (const c of ws.consignors) {
      const end = lastClosedEnd(ws, c.id);
      if (!end) continue;
      const snapshotKeys = new Set((ws.settlements ?? []).filter((s) => s.consignorId === c.id).flatMap((s) => s.entries.map(entryKey)));
      const hit = consignorEntries(ledger, c).find(
        (e) =>
          ((e.kind === "sale" && e.lineId && removed.has(e.lineId)) || (e.adjustmentId && removedAdj.has(e.adjustmentId))) &&
          ((e.date !== null && e.date <= end) || snapshotKeys.has(entryKey(e))),
      );
      if (hit) {
        throw new Error(
          `Order ${hit.orderId ?? ""} from this file falls inside ${c.name}'s closed statements (through ${end}), so the file can't be removed. Closed statements never change.`,
        );
      }
    }
  }
  return {
    ...ws,
    imports: ws.imports.filter((i) => i.id !== importId),
    lines: ws.lines.filter((l) => l.importId !== importId),
    adjustments: ws.adjustments.filter((a) => a.importId !== importId),
    ownerOverrides: Object.fromEntries(Object.entries(ws.ownerOverrides).filter(([k]) => !removed.has(k))),
    costs: Object.fromEntries(Object.entries(ws.costs).filter(([k]) => !removed.has(k))),
  };
}

function assertRule(rule: SplitRule) {
  if (!Number.isInteger(rule.consignorBps) || rule.consignorBps < 0 || rule.consignorBps > 10_000) {
    throw new RangeError("Consignor share must be between 0% and 100%.");
  }
}

export function normaliseTag(tag: string): string {
  return tag.trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
}

const FIRST_DAY = "2000-01-01";

/** Real calendar date in YYYY-MM-DD (rejects 2026-13-45, 2026-02-30). */
export function isValidDay(d: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
  const t = new Date(`${d}T00:00:00Z`);
  return !Number.isNaN(t.getTime()) && t.toISOString().slice(0, 10) === d;
}

function makeVersion(consignorId: string, rule: SplitRule, effectiveFrom: string, note: string, supersedes: string | null, now?: string): RuleVersion {
  return {
    id: newId("rv"),
    consignorId,
    consignorBps: rule.consignorBps,
    base: rule.base,
    costsConsidered: rule.base === "after_fees_and_costs",
    effectiveFrom,
    createdAt: now ?? new Date().toISOString(),
    note: note.slice(0, 140),
    supersedes,
  };
}

/** Latest version by effective date (then creation) — mirrored into Consignor.rule for display. */
function latestRule(versions: readonly RuleVersion[]): SplitRule {
  const v = [...versions].sort((a, b) => a.effectiveFrom.localeCompare(b.effectiveFrom) || a.createdAt.localeCompare(b.createdAt)).at(-1)!;
  return { consignorBps: v.consignorBps, base: v.base };
}

export function addConsignor(
  ws: Workspace,
  input: { name: string; tag: string; rule: SplitRule; effectiveFrom?: string; now?: string },
): Workspace {
  const name = input.name.trim().slice(0, 80);
  if (!name) throw new Error("Consignor name is required.");
  assertRule(input.rule);
  const tag = normaliseTag(input.tag);
  if (tag && ws.consignors.some((c) => c.tag === tag)) throw new Error(`Tag ${tag} is already used.`);
  const id = newId("csg");
  const v1 = makeVersion(id, input.rule, input.effectiveFrom ?? FIRST_DAY, "Initial agreement", null, input.now);
  const c: Consignor = { id, name, tag, rule: { ...input.rule }, rules: [v1] };
  return { ...ws, consignors: [...ws.consignors, c] };
}

/**
 * Change a consignor's split by ADDING a rule version (versions are never edited). The new version
 * can't start inside a closed statement period: paid/closed results never change silently.
 * Default start: the day after the last closed statement (or the beginning when nothing is closed).
 */
export function changeRule(
  ws: Workspace,
  consignorId: string,
  input: { rule: SplitRule; effectiveFrom?: string; note?: string; now?: string },
): Workspace {
  assertRule(input.rule);
  const c = ws.consignors.find((x) => x.id === consignorId);
  if (!c) throw new Error("Unknown consignor.");
  const closedEnd = lastClosedEnd(ws, consignorId);
  const earliest = closedEnd ? addDays(closedEnd, 1) : FIRST_DAY;
  const effectiveFrom = input.effectiveFrom ?? earliest;
  if (!isValidDay(effectiveFrom)) throw new Error("Start date must be a real date (YYYY-MM-DD).");
  if (effectiveFrom < earliest) {
    throw new Error(
      `Statements through ${closedEnd} are closed, so a new split can start on ${earliest} at the earliest. Closed statements never change.`,
    );
  }
  // Audit V2-m5: rules are chosen by ORDER date, periods by COMPLETED date. A closed sale ordered later than
  // the period end must not be re-priced either.
  const closedLineIds = new Set((ws.settlements ?? []).filter((s) => s.consignorId === consignorId).flatMap((s) => s.entries.map((e) => e.lineId)));
  const latestClosedOrder = ws.lines.filter((l) => closedLineIds.has(l.id)).map((l) => l.placedDate ?? l.date ?? "").sort().at(-1);
  if (latestClosedOrder && effectiveFrom <= latestClosedOrder) {
    throw new Error(`A closed statement includes a sale ordered on ${latestClosedOrder}, so a new split must start after that date.`);
  }
  const versions = c.rules.length ? c.rules : migrateConsignor(c).rules;
  const prev = [...versions].sort((a, b) => a.effectiveFrom.localeCompare(b.effectiveFrom) || a.createdAt.localeCompare(b.createdAt)).at(-1)!;
  if (prev.consignorBps === input.rule.consignorBps && prev.base === input.rule.base && prev.effectiveFrom === effectiveFrom) return ws;
  const v = makeVersion(consignorId, input.rule, effectiveFrom, input.note ?? "", prev.id, input.now);
  const rules = [...versions, v];
  return {
    ...ws,
    consignors: ws.consignors.map((x) => (x.id === consignorId ? { ...x, rules, rule: latestRule(rules) } : x)),
  };
}

/** Name/tag edits. A `rule` patch is routed to changeRule (new version, default start date). */
export function updateConsignor(
  ws: Workspace,
  id: string,
  patch: Partial<Pick<Consignor, "name" | "tag" | "rule">> & { effectiveFrom?: string; note?: string },
): Workspace {
  if (patch.rule) assertRule(patch.rule);
  const tag = patch.tag !== undefined ? normaliseTag(patch.tag) : undefined;
  if (tag && ws.consignors.some((c) => c.id !== id && c.tag === tag)) throw new Error(`Tag ${tag} is already used.`);
  const current = ws.consignors.find((c) => c.id === id);
  // Audit V2-m4: the tag decides which items belong to the consignor; changing it would silently move closed history.
  if (tag !== undefined && current && tag !== current.tag && (ws.settlements ?? []).some((s) => s.consignorId === id)) {
    throw new Error("This consignor has closed statements, so their tag can't change (it would move closed items). Assign items manually instead.");
  }
  let next: Workspace = {
    ...ws,
    consignors: ws.consignors.map((c) =>
      c.id === id
        ? {
            ...c,
            ...(patch.name !== undefined ? { name: patch.name.trim().slice(0, 80) || c.name } : {}),
            ...(tag !== undefined ? { tag } : {}),
          }
        : c,
    ),
  };
  if (patch.rule) next = changeRule(next, id, { rule: patch.rule, effectiveFrom: patch.effectiveFrom, note: patch.note });
  return next;
}

export function removeConsignor(ws: Workspace, id: string): Workspace {
  if ((ws.settlements ?? []).some((s) => s.consignorId === id)) {
    throw new Error("This consignor has closed statements, so they can't be deleted (their history must be kept).");
  }
  return {
    ...ws,
    consignors: ws.consignors.filter((c) => c.id !== id),
    payouts: ws.payouts.filter((p) => p.consignorId !== id),
    ownerOverrides: Object.fromEntries(Object.entries(ws.ownerOverrides).filter(([, v]) => v !== id)),
  };
}

export function setOwner(ws: Workspace, lineIds: readonly string[], owner: OwnerId | null): Workspace {
  if (owner && owner !== SELF_OWNER && !ws.consignors.some((c) => c.id === owner)) {
    throw new Error("Unknown consignor.");
  }
  const next = { ...ws.ownerOverrides };
  for (const id of lineIds) {
    if (owner === null) delete next[id];
    else next[id] = owner;
  }
  return { ...ws, ownerOverrides: next };
}

export function setCost(ws: Workspace, lineIds: readonly string[], cost: Cents | null): Workspace {
  if (cost !== null && (!isCents(cost) || cost < 0)) throw new RangeError("Cost must be a positive amount.");
  const next = { ...ws.costs };
  for (const id of lineIds) {
    if (cost === null) delete next[id];
    else next[id] = cost;
  }
  return { ...ws, costs: next };
}

export function addExpense(ws: Workspace, input: Omit<Expense, "id">): Workspace {
  if (!isCents(input.amount) || input.amount <= 0) throw new RangeError("Expense must be more than $0.");
  const label = input.label.trim().slice(0, 80);
  if (!label) throw new Error("Give the expense a short name.");
  return { ...ws, expenses: [...ws.expenses, { ...input, label, id: newId("exp") }] };
}

export function removeExpense(ws: Workspace, id: string): Workspace {
  return { ...ws, expenses: ws.expenses.filter((e) => e.id !== id) };
}

/**
 * Record a payment the seller made OUTSIDE LiveSplit (we never move money). When `settlementId` is
 * given it must be a closed statement of the same consignor; the statement then shows PARTIALLY_PAID/PAID.
 */
export function recordPayout(ws: Workspace, input: Omit<Payout, "id"> & { id?: string }): Workspace {
  if (!ws.consignors.some((c) => c.id === input.consignorId)) throw new Error("Unknown consignor.");
  if (!isCents(input.amount) || input.amount <= 0) throw new RangeError("Payout must be more than $0.");
  if (!isValidDay(input.date)) throw new Error("Payment date must be a real date (YYYY-MM-DD).");
  const closedOfC = (ws.settlements ?? []).filter((x) => x.consignorId === input.consignorId).sort((a, b) => b.number - a.number);
  const paidAgainst = (sid: string) => ws.payouts.filter((p) => p.settlementId === sid).reduce((a, p) => a + p.amount, 0);
  // Re-audit V2C n-4: a payment not tied to a statement is applied to the latest closed statement while it
  // still has money due — otherwise that statement keeps showing the full amount and invites paying twice.
  let settlementId = input.settlementId ?? null;
  const latestClosed = closedOfC[0];
  if (!settlementId && latestClosed && latestClosed.closingBalance - paidAgainst(latestClosed.id) > 0) settlementId = latestClosed.id;
  if (settlementId) {
    const s = (ws.settlements ?? []).find((x) => x.id === settlementId);
    if (!s || s.consignorId !== input.consignorId) throw new Error("That statement doesn't belong to this consignor.");
    // Audit V2-M1: unpaid balances carry into the next closed statement — pay against the latest one only.
    const latest = (ws.settlements ?? []).filter((x) => x.consignorId === input.consignorId).sort((a, b) => b.number - a.number)[0]!;
    if (latest.id !== s.id) {
      throw new Error(`Statement #${s.number}'s balance was carried into statement #${latest.number}. Record the payment against #${latest.number}.`);
    }
    const remaining = s.closingBalance - paidAgainst(s.id);
    if (input.amount > remaining) {
      throw new RangeError(
        remaining > 0
          ? `That's more than the ${(remaining / 100).toFixed(2)} still to pay on statement #${s.number}. Record the extra as a separate payment if you really paid more.`
          : `Statement #${s.number} is already paid in full.`,
      );
    }
  }
  const { id: forcedId, ...rest } = input;
  return { ...ws, payouts: [...ws.payouts, { ...rest, settlementId, note: input.note.slice(0, 140), id: forcedId ?? newId("pay") }] };
}

export function removePayout(ws: Workspace, id: string): Workspace {
  if ((ws.settlements ?? []).some((s) => s.payouts.some((p) => p.id === id))) {
    throw new Error("This payment is part of a closed statement and can't be deleted. Record a correction instead.");
  }
  return { ...ws, payouts: ws.payouts.filter((p) => p.id !== id) };
}

/** Close a consignor's draft statement through `periodEnd` (see settlement.ts). */
export function closeConsignorStatement(
  ws: Workspace,
  consignorId: string,
  periodEnd: string,
  opts: { now?: string; acknowledgeEstimatedFees?: boolean; acknowledgeWarnings?: boolean; id?: string } = {},
): Workspace {
  return closeStatement(ws, computeLedger(ws), consignorId, periodEnd, opts);
}

function migrateConsignor(c: Consignor): Consignor {
  if (c.rules && c.rules.length) return c;
  return {
    ...c,
    rules: [
      {
        id: `rv_${c.id}_1`,
        consignorId: c.id,
        consignorBps: c.rule.consignorBps,
        base: c.rule.base,
        costsConsidered: c.rule.base === "after_fees_and_costs",
        effectiveFrom: FIRST_DAY,
        createdAt: FIRST_DAY + "T00:00:00.000Z",
        note: "Migrated from a single rule",
        supersedes: null,
      },
    ],
  };
}

/** Bring a workspace saved by an earlier prototype version up to date (pure). */
export function migrateWorkspace(ws: Workspace): Workspace {
  return { ...ws, consignors: ws.consignors.map(migrateConsignor), settlements: ws.settlements ?? [] };
}

export function updateSettings(ws: Workspace, patch: Partial<Workspace["settings"]>): Workspace {
  const feeModel = patch.feeModel ?? ws.settings.feeModel;
  for (const v of [feeModel.commissionBps, feeModel.processingBps, feeModel.processingFixedCents]) {
    if (!Number.isInteger(v) || v < 0 || v > 10_000) throw new RangeError("Fee settings must be between 0 and 100%.");
  }
  return { ...ws, settings: { ...ws.settings, ...patch, feeModel } };
}

/**
 * Consignor tags found in item titles ("[MR]") or SKU prefixes ("MR-0042") that no consignor uses yet,
 * with how many lines carry them. Lets the UI suggest "Add consignor MR (11 items)" after an upload.
 */
export function suggestConsignorTags(ws: Workspace): { tag: string; lines: number }[] {
  const known = new Set(ws.consignors.map((c) => c.tag));
  const counts = new Map<string, number>();
  for (const l of ws.lines) {
    const found = new Set<string>();
    for (const m of l.title.matchAll(/\[([A-Za-z0-9]{1,8})\]/g)) found.add(normaliseTag(m[1]!));
    for (const t of found) if (t && !known.has(t)) counts.set(t, (counts.get(t) ?? 0) + 1);
  }
  return [...counts.entries()].map(([tag, lines]) => ({ tag, lines })).sort((a, b) => b.lines - a.lines);
}
