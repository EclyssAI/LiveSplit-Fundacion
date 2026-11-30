"use client";
import { useEffect, useRef, useState } from "react";

/** True when the user asked the OS to reduce motion. Safe on the server (false). */
export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const TALLY_MS = 420;

/**
 * Counts a displayed integer (cents) from its previous value to `target` over 420ms (ease-out).
 * Display only: intermediate values are never used for anything but rendering.
 * Instant under prefers-reduced-motion or when `enabled` is false.
 */
export function useTally(target: number, enabled = true): number {
  const [shown, setShown] = useState(target);
  const current = useRef(target);

  useEffect(() => {
    const from = current.current;
    if (from === target) return;
    const instant = !enabled || prefersReducedMotion();
    let raf = 0;
    const start = performance.now();
    const step = (now: number) => {
      const t = instant ? 1 : Math.min(1, (now - start) / TALLY_MS);
      // ease-out (cubic-bezier(0.25,1,0.5,1) approximated by easeOutQuart)
      const eased = 1 - Math.pow(1 - t, 4);
      const v = t >= 1 ? target : Math.round(from + (target - from) * eased);
      current.current = v;
      setShown(v);
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, enabled]);

  return shown;
}
