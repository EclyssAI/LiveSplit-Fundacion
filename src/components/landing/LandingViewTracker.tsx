"use client";
import { useEffect, useRef } from "react";
import { track } from "@/lib/analytics";

/** Fires landing_view once per mount (guarded against the dev double-invoke). Renders nothing. */
export function LandingViewTracker() {
  const sent = useRef(false);
  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    track("landing_view");
  }, []);
  return null;
}
