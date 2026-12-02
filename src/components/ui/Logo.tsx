import Image from "next/image";
import { BRAND_NAME, LOGO } from "@/lib/brand";
import { cn } from "./cn";

/**
 * ShowSplit logo (BRAND_KIT §4). Static SVGs from /public/brand, served as-is.
 * `variant`: "light" on canvas/white, "inverse" on ink, "mark" for the 32×32 slab alone.
 * Size it with a height class (e.g. h-7); the width follows the aspect ratio.
 */
export function Logo({
  variant = "light",
  className,
  decorative,
}: {
  variant?: "light" | "inverse" | "mark";
  className?: string;
  /** Next to visible brand text: hide from assistive tech (alt=""). */
  decorative?: boolean;
}) {
  const mark = variant === "mark";
  return (
    <Image
      src={mark ? LOGO.mark : variant === "inverse" ? LOGO.inverse : LOGO.light}
      alt={decorative ? "" : BRAND_NAME}
      width={mark ? 32 : LOGO.width}
      height={mark ? 32 : LOGO.height}
      unoptimized
      loading="eager"
      className={cn("block w-auto select-none", className)}
    />
  );
}
