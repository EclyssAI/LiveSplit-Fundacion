"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "./cn";

export interface ToastInput {
  message: string;
  /** success (default) auto-hides after 6s; error stays until dismissed (role=alert). */
  tone?: "success" | "error";
  action?: { label: string; onClick: () => void };
}

interface ToastState extends ToastInput {
  id: number;
}

const ToastContext = createContext<((t: ToastInput) => void) | null>(null);

/** Show a toast. Max one visible: a new toast replaces the current one. */
export function useToast(): (t: ToastInput) => void {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>.");
  return ctx;
}

export function ToastProvider({ children, className }: { children: ReactNode; className?: string }) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const nextId = useRef(1);
  const show = useCallback((t: ToastInput) => {
    setToast({ ...t, id: nextId.current++ });
  }, []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      {/* Live regions are always mounted so announcements are reliable. */}
      <div
        className={cn(
          // Top, so a toast never covers the form or sticky action bar it reports on (audit V2 m5):
          // below the 56px top bar on mobile, top-right on desktop (the nav rail is on the left).
          "pointer-events-none fixed inset-x-0 top-[calc(64px+env(safe-area-inset-top))] z-50 flex justify-center px-4 lg:left-auto lg:right-6 lg:top-6 lg:justify-end lg:px-0",
          className,
        )}
      >
        <div aria-live="polite" role="status" className="contents">
          {toast && toast.tone !== "error" ? <ToastCard key={toast.id} toast={toast} onDismiss={() => setToast(null)} /> : null}
        </div>
        <div role="alert" className="contents">
          {toast && toast.tone === "error" ? <ToastCard key={toast.id} toast={toast} onDismiss={() => setToast(null)} /> : null}
        </div>
      </div>
    </ToastContext.Provider>
  );
}

function ToastCard({ toast, onDismiss }: { toast: ToastState; onDismiss: () => void }) {
  const [paused, setPaused] = useState(false);
  const isError = toast.tone === "error";

  useEffect(() => {
    if (isError || paused) return;
    const t = setTimeout(onDismiss, 6000);
    return () => clearTimeout(t);
  }, [isError, paused, onDismiss]);

  return (
    <div
      data-testid="toast"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className={cn(
        "pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-md border bg-surface py-2.5 pl-4 pr-2 text-base shadow-float animate-[toast-in_var(--motion-base)_var(--ease-out)]",
        isError ? "border-negative" : "border-line",
      )}
    >
      {isError ? (
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden className="shrink-0 text-negative">
          <circle cx="8" cy="8" r="7" fill="currentColor" />
          <path d="M8 4.25v4.5" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="8" cy="11.4" r="1" fill="#fff" />
        </svg>
      ) : (
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden className="shrink-0 text-kept">
          <path d="M3.5 8.5l3 3 6-7" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
      <p className="min-w-0 flex-1 text-ink">{toast.message}</p>
      {toast.action ? (
        <button
          type="button"
          onClick={() => {
            toast.action?.onClick();
            onDismiss();
          }}
          className="touch-target h-8 rounded-sm px-2 type-label text-ink underline underline-offset-4 hover:bg-sunken"
        >
          {toast.action.label}
        </button>
      ) : null}
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="touch-target grid size-8 place-items-center rounded-sm text-ink-2 hover:bg-sunken hover:text-ink"
      >
        <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden>
          <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </button>
    </div>
  );
}
