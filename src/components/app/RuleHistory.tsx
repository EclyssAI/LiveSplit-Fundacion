"use client";
import { useState, type FormEvent } from "react";
import { BASE_LABELS, bpsToPercentString, type Consignor, type SplitBase } from "@/core";
import { AffixInput, Button, Field, Input, Pill, SegmentedControl, Select, useToast } from "@/components/ui";
import { actions } from "@/lib/workspace-store";
import { formatDate, formatEffective, splitLabel } from "./format";
import { BASE_OPTIONS, ruleSentence } from "./shared";

const PRESETS = [5000, 6000, 7000, 8000] as const;
const PRESET_OPTIONS = PRESETS.map((bps) => ({ value: String(bps), label: splitLabel(bps), description: `Consignor ${bps / 100}%, you ${100 - bps / 100}%` }));

/** "60" | "72.5" → basis points; null when not a valid 0–100 percent with ≤ 2 decimals. */
export function percentInputToBps(raw: string): number | null {
  const s = raw.trim().replace(/%$/, "");
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(s)) return null;
  const [w, f = ""] = s.split(".");
  const bps = Number(w) * 100 + Number((f + "00").slice(0, 2));
  return bps >= 0 && bps <= 10_000 ? bps : null;
}

/**
 * Split rule with its append-only version history. Saving creates a NEW version that starts on the
 * chosen date (default: the day after the last closed statement). The store refuses dates inside a
 * closed period; its message is shown as is.
 */
export function RuleHistory({ consignor, defaultFrom, closedThrough }: { consignor: Consignor; defaultFrom: string; closedThrough: string | null }) {
  const toast = useToast();
  const rule = consignor.rule;
  const [pct, setPct] = useState(() => bpsToPercentString(rule.consignorBps).replace("%", ""));
  const [base, setBase] = useState<SplitBase>(rule.base);
  const [from, setFrom] = useState(defaultFrom);
  const [note, setNote] = useState("");
  const [pctError, setPctError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const bps = percentInputToBps(pct);
  const pendingSentence = bps !== null ? ruleSentence({ ...consignor, rule: { consignorBps: bps, base } }) : null;
  const versions = [...consignor.rules].sort((a, b) => b.effectiveFrom.localeCompare(a.effectiveFrom) || b.createdAt.localeCompare(a.createdAt));
  const presetValue = bps !== null && PRESETS.some((p) => p === bps) ? String(bps) : null;

  function submit(e: FormEvent) {
    e.preventDefault();
    if (bps === null) {
      setPctError("Enter a percent from 0 to 100 (up to 2 decimals).");
      return;
    }
    setPctError(null);
    if (bps === rule.consignorBps && base === rule.base) {
      setError("That is already the current split. Change the percent or what it's worked out on to save a new version.");
      return;
    }
    const r = actions.changeRule(consignor.id, { rule: { consignorBps: bps, base }, effectiveFrom: from, note: note.trim() });
    if (!r.ok) {
      setError(r.error);
      return;
    }
    setError(null);
    setNote("");
    toast({ message: `New split saved: ${splitLabel(bps)} from ${formatDate(from)}` });
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <p className="text-base text-ink">
          <span className="type-label">Current: </span>
          {ruleSentence(consignor)}
        </p>
        <p className="text-sm text-ink-3">
          {closedThrough
            ? `Statements through ${formatDate(closedThrough)} are closed and keep the split they were closed with.`
            : "No statement is closed yet, so a new split can start from any date."}
        </p>
      </div>

      <form onSubmit={submit} className="flex flex-col gap-4 rounded-sm border border-line px-4 py-4" aria-label="Save a new split version" data-testid="rule-form">
        <h3 className="type-heading text-lg">Change the split</h3>
        <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end">
          <SegmentedControl
            label="Preset (consignor first)"
            options={PRESET_OPTIONS}
            value={presetValue}
            onChange={(v) => {
              setPct(String(Number(v) / 100));
              setPctError(null);
            }}
          />
          <Field label="Consignor %" error={pctError} className="w-28">
            {(ids) => <AffixInput {...ids} suffix="%" value={pct} onChange={(e) => setPct(e.target.value)} data-testid="rule-percent" />}
          </Field>
          <Field label="Split on">
            {(ids) => (
              <Select {...ids} value={base} onChange={(e) => setBase(e.target.value as SplitBase)} data-testid="rule-base">
                {BASE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-[12rem_1fr]">
          <Field label="Starts on" help="Sales ordered on or after this date.">
            {(ids) => <Input {...ids} type="date" value={from} onChange={(e) => setFrom(e.target.value)} required data-testid="rule-effective" />}
          </Field>
          <Field label="Note" help="Optional, e.g. “New agreement signed Nov 20”.">
            {(ids) => <Input {...ids} value={note} onChange={(e) => setNote(e.target.value)} maxLength={140} data-testid="rule-note" />}
          </Field>
        </div>
        <p className="text-sm text-ink-2" aria-live="polite">
          {pendingSentence ? `Applies to sales ordered on or after ${formatDate(from)}. Closed statements don't change. ${pendingSentence}` : "Enter a percent to see the new rule."}
        </p>
        {error ? (
          <p role="alert" className="text-sm text-negative" data-testid="rule-error">
            {error}
          </p>
        ) : null}
        <div>
          <Button type="submit" data-testid="rule-save">
            Save new version
          </Button>
        </div>
      </form>

      <div>
        <h3 className="mb-2 type-heading text-lg">Versions</h3>
        <ol className="flex flex-col divide-y divide-line rounded-sm border border-line" data-testid="rule-versions">
          {versions.map((v, i) => (
            <li key={v.id} data-testid="rule-version" className="grid gap-1 px-4 py-3 sm:grid-cols-[1fr_auto] sm:items-baseline">
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 text-base">
                  <span className="type-label">
                    {bpsToPercentString(v.consignorBps)} of {BASE_LABELS[v.base].toLowerCase()}
                  </span>
                  {i === 0 ? <Pill kind="complete">Latest</Pill> : null}
                </p>
                <p className="text-sm text-ink-2">
                  Effective {formatEffective(v.effectiveFrom, true)}
                  {v.note ? `. ${v.note}` : ""}
                </p>
              </div>
              <p className="text-sm text-ink-3 tnum">Recorded {formatDate(v.createdAt.slice(0, 10))}</p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
