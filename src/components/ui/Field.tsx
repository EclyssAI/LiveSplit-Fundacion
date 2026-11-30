"use client";
import { useId, type ComponentProps, type ReactNode } from "react";
import { cn } from "./cn";

export const controlClasses =
  "touch-target h-10 w-full rounded-sm border border-line-strong bg-surface px-3 text-base text-ink placeholder:text-ink-3 transition-colors duration-[var(--motion-fast)] hover:border-ink-2 disabled:opacity-50 aria-[invalid=true]:border-2 aria-[invalid=true]:border-negative";

export interface FieldIds {
  id: string;
  "aria-describedby"?: string;
  "aria-invalid"?: true;
}

export interface FieldProps {
  label: ReactNode;
  /** Help text below the control (ink-3). */
  help?: ReactNode;
  /** Error message below the control; sets aria-invalid on the control. */
  error?: string | null;
  /** Visually hide the label (still read by screen readers). */
  hideLabel?: boolean;
  required?: boolean;
  className?: string;
  /** Render prop receives the id/aria wiring for the control. */
  children: (ids: FieldIds) => ReactNode;
}

/** Label above, control, help/error below — all linked for assistive tech. */
export function Field({ label, help, error, hideLabel, required, className, children }: FieldProps) {
  const id = useId();
  const helpId = `${id}-help`;
  const errId = `${id}-err`;
  const describedBy = [help ? helpId : null, error ? errId : null].filter(Boolean).join(" ") || undefined;
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className={cn("text-sm type-label text-ink", hideLabel && "sr-only")}>
        {label}
        {required ? <span className="text-ink-3"> (required)</span> : null}
      </label>
      {children({ id, "aria-describedby": describedBy, ...(error ? { "aria-invalid": true as const } : {}) })}
      {help ? (
        <p id={helpId} className="text-sm text-ink-3">
          {help}
        </p>
      ) : null}
      {error ? (
        <p id={errId} className="flex items-start gap-1.5 text-sm text-negative">
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden className="mt-0.5 shrink-0">
            <circle cx="8" cy="8" r="7" fill="currentColor" />
            <path d="M8 4.25v4.5" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="8" cy="11.4" r="1" fill="#fff" />
          </svg>
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}

export type InputProps = ComponentProps<"input">;

/** Bare styled input. Pair with <Field> for a label. */
export function Input({ className, ...rest }: InputProps) {
  return <input className={cn(controlClasses, className)} {...rest} />;
}

export type SelectProps = ComponentProps<"select">;

/** Bare styled native select. Pair with <Field> for a label. */
export function Select({ className, children, ...rest }: SelectProps) {
  return (
    <div className="relative">
      <select className={cn(controlClasses, "appearance-none pr-9", className)} {...rest}>
        {children}
      </select>
      <svg
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-2"
        width="12"
        height="12"
        viewBox="0 0 12 12"
        aria-hidden
      >
        <path d="M2.5 4.5L6 8l3.5-3.5" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      </svg>
    </div>
  );
}

/** Input with an inside suffix/prefix ("%", "$"). Right-aligned tabular figures. */
export function AffixInput({
  prefix,
  suffix,
  className,
  ...rest
}: InputProps & { prefix?: string; suffix?: string }) {
  return (
    <div className="relative">
      {prefix ? (
        <span aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3">
          {prefix}
        </span>
      ) : null}
      <input
        inputMode="decimal"
        className={cn(controlClasses, "text-right tnum", prefix && "pl-7", suffix && "pr-8", className)}
        {...rest}
      />
      {suffix ? (
        <span aria-hidden className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-3">
          {suffix}
        </span>
      ) : null}
    </div>
  );
}
