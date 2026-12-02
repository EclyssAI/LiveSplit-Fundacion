import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "./cn";

export type ButtonVariant = "primary" | "secondary" | "quiet" | "destructive";
export type ButtonSize = "md" | "sm";

const base =
  "touch-target inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-sm type-label text-base transition-colors duration-[var(--motion-fast)] ease-[var(--ease-out)] disabled:opacity-50 aria-disabled:opacity-50 select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-ink";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-ink text-surface hover:bg-ink-hover",
  secondary: "bg-surface text-ink border border-line-strong hover:bg-sunken",
  quiet: "text-ink underline-offset-4 hover:underline decoration-1",
  destructive: "bg-negative text-surface hover:bg-[#962019]",
};

const sizes: Record<ButtonSize, string> = {
  md: "h-10 px-4",
  sm: "h-8 px-3 text-sm",
};

export function buttonClasses(variant: ButtonVariant = "secondary", size: ButtonSize = "md", className?: string) {
  return cn(base, variants[variant], variant === "quiet" ? (size === "sm" ? "h-8 px-1 text-sm" : "h-10 px-1") : sizes[size], className);
}

export interface ButtonProps extends Omit<ComponentProps<"button">, "children"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** When true the button keeps its width and shows `loadingLabel` (e.g. "Exporting…"). */
  loading?: boolean;
  loadingLabel?: string;
  icon?: ReactNode;
  children: ReactNode;
}

/** Verb-first, sentence-case label. One primary per view. */
export function Button({
  variant = "secondary",
  size = "md",
  loading = false,
  loadingLabel,
  icon,
  className,
  children,
  type = "button",
  disabled,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClasses(variant, size, className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {icon}
      {loading && loadingLabel ? (
        <span className="grid">
          {/* keep width: render both labels in the same cell, hide the inactive one */}
          <span className="invisible col-start-1 row-start-1" aria-hidden>
            {children}
          </span>
          <span className="col-start-1 row-start-1">{loadingLabel}</span>
        </span>
      ) : (
        children
      )}
    </button>
  );
}

export interface ButtonLinkProps extends ComponentProps<typeof Link> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

/** A Next.js Link styled as a button (navigation, not an action). */
export function ButtonLink({ variant = "secondary", size = "md", className, ...rest }: ButtonLinkProps) {
  return <Link className={buttonClasses(variant, size, className)} {...rest} />;
}
