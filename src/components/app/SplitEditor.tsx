"use client";
import { useEffect, useId, useRef, useState } from "react";
import { addDays, bpsToPercentString, type Consignor, type SplitBase, type SplitRule } from "@/core";
import { AffixInput, displayMoney, SegmentedControl, Select, useToast } from "@/components/ui";
import { actions } from "@/lib/workspace-store";
import { formatDate, splitLabel } from "./format";
import { percentInputToBps } from "./RuleHistory";
import { BASE_OPTIONS, ruleSentence } from "./shared";

const PRESETS = [5000, 6000, 7000, 8000] as const;
const PRESET_OPTIONS = PRESETS.map((bps) => ({ value: String(bps), label: splitLabel(bps), description: `Consignor ${bps / 100}%, you ${100 - bps / 100}%` }));

export interface SplitEditorProps {
  consignor: Consignor;
  /** Current balance from the engine, announced after a change. */
  balance: number;
  compact?: boolean;
  /** End of the last closed statement (new versions start the day after), or null when nothing is closed. */
  closedThrough?: string | null;
}

const TYPE_DELAY = 700;

/**
 * Split control: presets + custom % + base. Changes apply immediately (live recalculation),
 * then a debounced toast offers Undo and a live region announces the new balance.
 */
export function SplitEditor({ consignor, balance, compact = false, closedThrough = null }: SplitEditorProps) {
  const toast = useToast();
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [announce, setAnnounce] = useState(false);
  const burstStart = useRef<SplitRule | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Typed percents are saved after a pause (or on blur/Enter) so "7" → "75" makes ONE rule version, not two.
  const typed = useRef<{ timer: ReturnType<typeof setTimeout>; rule: SplitRule } | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
      if (typed.current) clearTimeout(typed.current.timer);
    },
    [],
  );

  function flushTyped() {
    const t = typed.current;
    if (!t) return;
    clearTimeout(t.timer);
    typed.current = null;
    apply(t.rule);
  }

  function scheduleTyped(next: SplitRule) {
    if (typed.current) clearTimeout(typed.current.timer);
    typed.current = { rule: next, timer: setTimeout(flushTyped, TYPE_DELAY) };
  }

  const rule = consignor.rule;
  const first = consignor.name.replace(/\s*\(sample\)$/, "");

  function apply(next: SplitRule) {
    if (next.consignorBps === rule.consignorBps && next.base === rule.base) return;
    if (!burstStart.current) burstStart.current = rule;
    const r = actions.updateConsignor(consignor.id, { rule: next });
    if (!r.ok) {
      setError(r.error);
      return;
    }
    setError(null);
    setAnnounce(false);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const before = burstStart.current;
      burstStart.current = null;
      setAnnounce(true);
      toast({
        message: `Split for ${first} changed to ${splitLabel(next.consignorBps)} ${next.base === before?.base ? "" : `(${BASE_OPTIONS.find((o) => o.value === next.base)?.label.toLowerCase()})`}`.trim(),
        action: before
          ? {
              label: "Undo",
              onClick: () => {
                actions.updateConsignor(consignor.id, { rule: before });
                setDraft(null);
              },
            }
          : undefined,
      });
    }, 500);
  }

  const presetValue = PRESETS.some((p) => p === rule.consignorBps) ? String(rule.consignorBps) : null;

  return (
    <div className="flex flex-col gap-3">
      <div className={compact ? "flex flex-wrap items-end gap-3" : "flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end"}>
        <SegmentedControl
          label={`Split for ${first} (consignor first)`}
          options={PRESET_OPTIONS}
          value={presetValue}
          size={compact ? "sm" : "md"}
          onChange={(v) => {
            setDraft(null);
            apply({ ...rule, consignorBps: Number(v) });
          }}
        />
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-pct`} className="text-sm type-label">
            Custom %
          </label>
          <AffixInput
            id={`${id}-pct`}
            suffix="%"
            data-testid="split-percent"
            className={compact ? "h-8 w-24" : "w-28"}
            value={draft ?? bpsToPercentString(rule.consignorBps).replace("%", "")}
            aria-invalid={error ? true : undefined}
            aria-describedby={`${id}-rule`}
            onChange={(e) => {
              const v = e.target.value;
              setDraft(v);
              const bps = percentInputToBps(v);
              if (bps === null) {
                if (typed.current) clearTimeout(typed.current.timer);
                typed.current = null;
                setError(v.trim() === "" ? null : "Enter a percent from 0 to 100 (up to 2 decimals).");
                return;
              }
              setError(null);
              scheduleTyped({ ...rule, consignorBps: bps });
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") flushTyped();
            }}
            onBlur={() => {
              flushTyped();
              if (percentInputToBps(draft ?? "") !== null || draft === null) setDraft(null);
            }}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-base`} className="text-sm type-label">
            Split on
          </label>
          <Select
            id={`${id}-base`}
            data-testid="split-base"
            value={rule.base}
            className={compact ? "h-8 py-0 text-table" : undefined}
            onChange={(e) => apply({ ...rule, base: e.target.value as SplitBase })}
          >
            {BASE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
        </div>
      </div>
      <p id={`${id}-rule`} className="text-sm text-ink-2">
        {ruleSentence(consignor)}
      </p>
      <p className="text-sm text-ink-3" data-testid="split-applies">
        {closedThrough
          ? `Applies to sales ordered on or after ${formatDate(addDays(closedThrough, 1))}. Closed statements don't change.`
          : "Applies to every sale so far, since no statement is closed yet. Closed statements don't change."}
      </p>
      {error ? (
        <p role="alert" className="text-sm text-negative">
          {error}
        </p>
      ) : null}
      <p aria-live="polite" className="sr-only">
        {announce ? `${first}'s balance is now ${displayMoney(balance)}.` : ""}
      </p>
    </div>
  );
}
