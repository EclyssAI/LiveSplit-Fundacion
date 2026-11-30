"use client";
import type { ReactNode } from "react";
import { ButtonLink, type ButtonSize, type ButtonVariant } from "@/components/ui/Button";
import { track } from "@/lib/analytics";

export const DEMO_HREF = "/app?demo=1";
/** Demo that opens straight on Marcus's statement (late-refund clawback visible). */
export const DEMO_STATEMENT_HREF = "/app?demo=1&open=marcus";

/** Link into the demo workspace. Fires cta_demo_click with where on the page it was clicked. */
export function DemoLink({
  location,
  variant = "primary",
  size = "md",
  className,
  testId,
  children,
}: {
  location: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  testId?: string;
  children: ReactNode;
}) {
  return (
    <ButtonLink
      href={DEMO_HREF}
      variant={variant}
      size={size}
      className={className}
      data-testid={testId}
      onClick={() => track("cta_demo_click", { location })}
    >
      {children}
    </ButtonLink>
  );
}

/** Same-page link to the pricing form. Fires pricing_cta_click. */
export function PricingLink({
  location,
  variant = "secondary",
  size = "md",
  className,
  children,
}: {
  location: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  children: ReactNode;
}) {
  return (
    <ButtonLink
      href="#pricing"
      variant={variant}
      size={size}
      className={className}
      onClick={() => track("pricing_cta_click", { location })}
    >
      {children}
    </ButtonLink>
  );
}
