/**
 * Pure workspace operations. Every function returns a NEW workspace; nothing mutates input.
 * The UI keeps one Workspace in state, calls these, and renders computeLedger(ws).
 */
import { parseCsvText, type ParsedCsv } from "./csv";
import { detectMapping, validateMapping, type MappingResult } from "./mapping";
import { isCents, type Cents } from "./money";
import { normalizeRows } from "./normalize";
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

export function addConsignor(ws: Workspace, input: { name: string; tag: string; rule: SplitRule }): Workspace {
  const name = input.name.trim().slice(0, 80);
  if (!name) throw new Error("Consignor name is required.");
  assertRule(input.rule);
  const tag = normaliseTag(input.tag);
  if (tag && ws.consignors.some((c) => c.tag === tag)) throw new Error(`Tag ${tag} is already used.`);
  const c: Consignor = { id: newId("csg"), name, tag, rule: { ...input.rule } };
  return { ...ws, consignors: [...ws.consignors, c] };
}

export function updateConsignor(
  ws: Workspace,
  id: string,
  patch: Partial<Pick<Consignor, "name" | "tag" | "rule">>,
): Workspace {
  if (patch.rule) assertRule(patch.rule);
  const tag = patch.tag !== undefined ? normaliseTag(patch.tag) : undefined;
  if (tag && ws.consignors.some((c) => c.id !== id && c.tag === tag)) throw new Error(`Tag ${tag} is already used.`);
  return {
    ...ws,
    consignors: ws.consignors.map((c) =>
      c.id === id
        ? {
            ...c,
            ...(patch.name !== undefined ? { name: patch.name.trim().slice(0, 80) || c.name } : {}),
            ...(tag !== undefined ? { tag } : {}),
            ...(patch.rule ? { rule: { ...patch.rule } } : {}),
          }
        : c,
    ),
  };
}

export function removeConsignor(ws: Workspace, id: string): Workspace {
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

export function recordPayout(ws: Workspace, input: Omit<Payout, "id">): Workspace {
  if (!ws.consignors.some((c) => c.id === input.consignorId)) throw new Error("Unknown consignor.");
  if (!isCents(input.amount) || input.amount <= 0) throw new RangeError("Payout must be more than $0.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) throw new Error("Payout date must be YYYY-MM-DD.");
  return { ...ws, payouts: [...ws.payouts, { ...input, note: input.note.slice(0, 140), id: newId("pay") }] };
}

export function removePayout(ws: Workspace, id: string): Workspace {
  return { ...ws, payouts: ws.payouts.filter((p) => p.id !== id) };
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
