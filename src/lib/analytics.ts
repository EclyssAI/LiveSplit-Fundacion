"use client";
import { track as vercelTrack } from "@vercel/analytics";
import type { EventName, EventRequest } from "@/contracts/api";

const KEY = "livesplit.sid";

/** Anonymous per-tab id. No cookies, no fingerprinting, no personal data. */
function sessionId(): string {
  try {
    let id = sessionStorage.getItem(KEY);
    if (!id) {
      id = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => (b % 36).toString(36)).join("");
      sessionStorage.setItem(KEY, id);
    }
    return id;
  } catch {
    return "nostorage00";
  }
}

const SRC_KEY = "livesplit.src";

/**
 * Acquisition source for the validation experiment (docs/REAL_DATA_ACQUISITION.md §6): the landing URL's
 * `?src=` (e.g. `validation_reddit_whatnot`) is kept for the tab and attached to every event and to the
 * early-access form. Only [a-z0-9_-]{1,40}; anything else is ignored. Default "direct".
 */
export function getSource(): string {
  if (typeof window === "undefined") return "direct";
  try {
    const fromUrl = new URLSearchParams(location.search).get("src")?.toLowerCase() ?? "";
    if (/^[a-z0-9_-]{1,40}$/.test(fromUrl)) sessionStorage.setItem(SRC_KEY, fromUrl);
    return sessionStorage.getItem(SRC_KEY) ?? "direct";
  } catch {
    return "direct";
  }
}

/** Fire-and-forget event for the validation funnel (stored locally by /api/events). */
export function track(name: EventName, props?: EventRequest["props"]): void {
  if (typeof window === "undefined") return;
  const withSrc = { ...(props ?? {}), src: getSource() };
  // Funnel events also go to Vercel Web Analytics (cookie-less; no-op outside Vercel) so the public demo is measurable
  // without a database. Same anonymous props, no personal data.
  try {
    vercelTrack(name, withSrc);
  } catch {
    /* analytics must never break the app */
  }
  const body = JSON.stringify({ name, sessionId: sessionId(), props: withSrc } satisfies EventRequest);
  try {
    if (navigator.sendBeacon?.(new URL("/api/events", location.origin), new Blob([body], { type: "application/json" }))) return;
  } catch {
    /* fall through */
  }
  void fetch("/api/events", { method: "POST", body, headers: { "content-type": "application/json" }, keepalive: true }).catch(() => {});
}
