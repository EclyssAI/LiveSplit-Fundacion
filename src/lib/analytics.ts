"use client";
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

/** Fire-and-forget event for the validation funnel (stored locally by /api/events). */
export function track(name: EventName, props?: EventRequest["props"]): void {
  if (typeof window === "undefined") return;
  const body = JSON.stringify({ name, sessionId: sessionId(), ...(props ? { props } : {}) } satisfies EventRequest);
  try {
    if (navigator.sendBeacon?.(new URL("/api/events", location.origin), new Blob([body], { type: "application/json" }))) return;
  } catch {
    /* fall through */
  }
  void fetch("/api/events", { method: "POST", body, headers: { "content-type": "application/json" }, keepalive: true }).catch(() => {});
}
