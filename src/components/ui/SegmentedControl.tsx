"use client";
import { useId, useRef, type KeyboardEvent } from "react";
import { cn } from "./cn";

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  /** Optional accessible description per option. */
  description?: string;
}

export interface SegmentedControlProps<T extends string> {
  /** Accessible group label (visible unless hideLabel). */
  label: string;
  hideLabel?: boolean;
  options: readonly SegmentedOption<T>[];
  /** Current value; null = none selected (e.g. a custom % that matches no preset). */
  value: T | null;
  onChange: (value: T) => void;
  size?: "md" | "sm";
  className?: string;
  "data-testid"?: string;
}

/** Radio group styled as a segmented control. Arrow keys move and select; Home/End jump. */
export function SegmentedControl<T extends string>({
  label,
  hideLabel,
  options,
  value,
  onChange,
  size = "md",
  className,
  ...rest
}: SegmentedControlProps<T>) {
  const id = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const selectedIndex = options.findIndex((o) => o.value === value);
  const focusIndex = selectedIndex >= 0 ? selectedIndex : 0;

  function move(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    let next = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (i + 1) % options.length;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (i - 1 + options.length) % options.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = options.length - 1;
    if (next < 0) return;
    e.preventDefault();
    const opt = options[next];
    if (!opt) return;
    onChange(opt.value);
    refs.current[next]?.focus();
  }

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <span id={`${id}-label`} className={cn("text-sm type-label text-ink", hideLabel && "sr-only")}>
        {label}
      </span>
      <div
        role="radiogroup"
        aria-labelledby={`${id}-label`}
        className="inline-flex w-full max-w-full overflow-x-auto rounded-sm border border-line-strong bg-surface p-0.5 sm:w-auto"
        data-testid={rest["data-testid"]}
      >
        {options.map((o, i) => {
          const checked = o.value === value;
          return (
            <button
              key={o.value}
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              role="radio"
              aria-checked={checked}
              tabIndex={i === focusIndex ? 0 : -1}
              title={o.description}
              onClick={() => onChange(o.value)}
              onKeyDown={(e) => move(e, i)}
              className={cn(
                "touch-target flex-1 whitespace-nowrap rounded-[4px] px-3 type-label tnum transition-colors duration-[var(--motion-fast)] sm:flex-none",
                size === "md" ? "h-9 text-base" : "h-7 text-sm",
                checked ? "bg-ink text-surface" : "text-ink-2 hover:bg-sunken hover:text-ink",
              )}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
