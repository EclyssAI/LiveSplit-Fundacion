"use client";
import { useEffect, useId, useRef, useState } from "react";
import { bpsToPercentString, type Consignor, type SplitBase, type SplitRule } from "@/core";
import { AffixInput, displayMoney, SegmentedControl, Select, useToast } from "@/components/ui";
import { actions } from "@/lib/workspace-store";
import { splitLabel } from "./format";
import { BASE_OPTIONS, ruleSentence } from "./shared";

const PRESETS = [5000, 6000, 7000, 8000] as const;
const PRESET_OPTIONS = PRESETS.map((bps) => ({ value: String(bps), label: splitLabel(bps), description: `Consignor ${bps / 100}%, you ${100 - bps / 100}%` }));

/** "60" | "72.5" → basis points; null when not a valid 0–100 percent with ≤ 2 decimals. */
function percentInputToBps(raw: string): number | null {
  const s = raw.trim().replace(/%$/, "");
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(s)) return null;
  const [w, f = ""] = s.split(".");
  const bps = Number(w) * 100 + Number((f + "00").slice(0, 2));
  return bps >= 0 && bps <= 10_000 ? bps : null;
}

export interface SplitEditorProps {
  consignor: Consignor;
  /** Current balance from the engine, announced after a change. */
  balance: number;
  compact?: boolean;
}

/**
 * Split control: presets + custom % + base. Changes apply immediately (live recalculation),
 * then a debounced toast offers Undo and a live region announces the new balance.
 */
export function SplitEditor({ consignor, balance, compact = false }: SplitEditorProps) {
  const toast = useToast();
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [announce, setAnnounce] = useState(false);
  const burstStart = useRef<SplitRule | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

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
                setError(v.trim() === "" ? null : "Enter a percent from 0 to 100 (up to 2 decimals).");
                return;
              }
              apply({ ...rule, consignorBps: bps });
            }}
            onBlur={() => {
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
      <p className="text-sm text-ink-3">Applies to every imported sale, including weeks you&rsquo;ve already paid.</p>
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
