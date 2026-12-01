"use client";
import { useState, type FormEvent } from "react";
import type { InterestRequest, InterestResponse } from "@/contracts/api";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { cn } from "@/components/ui/cn";
import { getSource, track } from "@/lib/analytics";
import { BRAND_NAME, EARLY_ACCESS_CTA, INTEREST_OPEN, PRICE_NOTE } from "@/lib/brand";

type Sells = InterestRequest["sellsOnWhatnot"];
type Count = InterestRequest["consignors"];
type Pay = InterestRequest["wouldPay"];
type FieldKey = "email" | "sellsOnWhatnot" | "consignors" | "wouldPay";
type Status =
  | { kind: "idle" }
  | { kind: "sending" }
  | { kind: "error"; message: string; field: FieldKey | null }
  | { kind: "done"; email: string };

/** Minimal early-access interest. Closed unless INTEREST_OPEN (durable storage + owner approval). */
export function InterestForm() {
  const [email, setEmail] = useState("");
  // No preselected answers: defaults would bias the intent data.
  const [sells, setSells] = useState<Sells | "">("");
  const [count, setCount] = useState<Count | "">("");
  const [pay, setPay] = useState<Pay | "">("");
  const [volunteer, setVolunteer] = useState(false);
  const [website, setWebsite] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  if (!INTEREST_OPEN) {
    return (
      <div data-testid="interest-closed" className="mt-5 space-y-2 text-base text-ink-2">
        <p className="type-label text-ink">{EARLY_ACCESS_CTA}</p>
        <p>{PRICE_NOTE}</p>
        <p>The early-access list opens soon. We&apos;re not collecting emails on this demo yet, so there&apos;s nothing to sign up for today.</p>
      </div>
    );
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status.kind === "sending") return;
    track("pricing_cta_click", { location: "pricing_form" });
    if (!sells) return setStatus({ kind: "error", field: "sellsOnWhatnot", message: "Tell us whether you sell on Whatnot." });
    if (!count) return setStatus({ kind: "error", field: "consignors", message: "Pick roughly how many consignors you sell for." });
    if (!pay) return setStatus({ kind: "error", field: "wouldPay", message: "Tell us whether $9.99/month would work for you." });
    setStatus({ kind: "sending" });
    const body: InterestRequest = { email: email.trim(), sellsOnWhatnot: sells, consignors: count, wouldPay: pay, volunteer, website, source: `landing:${getSource()}`.slice(0, 60) };
    try {
      const res = await fetch("/api/interest", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const data = (await res.json().catch(() => null)) as InterestResponse | null;
      if (data && data.ok) {
        track("interest_submitted", { sells, consignors: count, would_pay: pay, volunteer });
        return setStatus({ kind: "done", email: email.trim() });
      }
      const message = data && !data.ok ? data.error : `Something went wrong (HTTP ${res.status}). Try again.`;
      setStatus({ kind: "error", message, field: /email/i.test(message) ? "email" : null });
    } catch {
      setStatus({ kind: "error", field: null, message: "Couldn't reach the server. Check your connection and try again." });
    }
  }

  if (status.kind === "done") {
    return (
      <div data-testid="interest-success" role="status" className="mt-5 rounded-sm bg-kept-soft p-5 text-kept">
        <p className="type-heading text-xl">You&apos;re on the list.</p>
        <p className="mt-1 text-base text-ink">
          We&apos;ll email <strong className="font-[650] break-all">{status.email}</strong> about {BRAND_NAME} early access. Nothing is charged.
        </p>
      </div>
    );
  }

  const err = status.kind === "error" ? status : null;
  const fieldError = (f: FieldKey) => (err?.field === f ? err.message : null);

  return (
    <form data-testid="interest-form" noValidate onSubmit={onSubmit} className="mt-5 space-y-5">
      <p className="text-sm text-ink-2">{PRICE_NOTE}</p>
      <Field label="Email" required error={fieldError("email")} help="Only used to contact you about early access.">
        {(ids) => (
          <Input {...ids} data-testid="interest-email" type="email" name="email" autoComplete="email" inputMode="email" placeholder="name@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
        )}
      </Field>
      <RadioRow legend="Do you sell on Whatnot?" name="sellsOnWhatnot" value={sells} onChange={setSells} error={fieldError("sellsOnWhatnot")}
        options={[{ value: "yes", label: "Yes" }, { value: "planning", label: "Planning to" }, { value: "no", label: "No" }]} />
      <RadioRow legend="Roughly how many consignors do you sell for?" name="consignors" value={count} onChange={setCount} error={fieldError("consignors")}
        options={[{ value: "0", label: "None" }, { value: "1-3", label: "1–3" }, { value: "4-10", label: "4–10" }, { value: "10+", label: "More than 10" }]} />
      <RadioRow legend="Would you use it at $9.99/month?" name="wouldPay" value={pay} onChange={setPay} error={fieldError("wouldPay")}
        options={[{ value: "yes", label: "Yes" }, { value: "maybe", label: "Maybe" }, { value: "no", label: "No" }]} />
      <label className="flex items-start gap-2 text-base text-ink">
        <input type="checkbox" name="volunteer" checked={volunteer} onChange={(e) => setVolunteer(e.target.checked)} className="mt-1 size-4" data-testid="interest-volunteer" />
        <span>I&apos;d help validate it with one anonymised weekly report (we&apos;ll send instructions; never upload real files here).</span>
      </label>
      <div aria-hidden className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden">
        <label htmlFor="interest-website">Website</label>
        <input id="interest-website" type="text" name="website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
      </div>
      {err && err.field === null ? (
        <p role="alert" className="flex items-start gap-1.5 text-sm text-negative">
          <ErrorIcon />
          <span>{err.message}</span>
        </p>
      ) : null}
      <div>
        <Button type="submit" variant="primary" data-testid="interest-submit" loading={status.kind === "sending"} loadingLabel="Sending…" className="w-full sm:w-auto">
          {EARLY_ACCESS_CTA}
        </Button>
        <p className="mt-2 text-sm text-ink-3">
          Privacy: we store only these answers, never share them, and delete them on request (reply to any email from us and we remove your answers). No financial files are collected here.
        </p>
      </div>
    </form>
  );
}

function RadioRow<T extends string>({
  legend,
  name,
  options,
  value,
  onChange,
  error,
}: {
  legend: string;
  name: string;
  options: { value: T; label: string }[];
  value: T | "";
  onChange: (v: T) => void;
  error: string | null;
}) {
  const errId = `${name}-err`;
  return (
    <fieldset aria-describedby={error ? errId : undefined} aria-invalid={error ? true : undefined}>
      <legend className="text-sm type-label text-ink">
        {legend}
        <span className="text-ink-3"> (required)</span>
      </legend>
      <div className="mt-1.5 flex flex-wrap gap-2">
        {options.map((o) => (
          <label
            key={o.value}
            className={cn(
              "touch-target relative inline-flex h-10 cursor-pointer items-center gap-2 rounded-sm border px-3 text-base transition-colors duration-[var(--motion-fast)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink",
              value === o.value ? "border-ink bg-ink text-surface" : "border-line-strong bg-surface text-ink hover:bg-sunken",
              error && value !== o.value && "border-negative",
            )}
          >
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={value === o.value}
              onChange={() => onChange(o.value)}
              className="sr-only"
            />
            {o.label}
          </label>
        ))}
      </div>
      {error ? (
        <p id={errId} className="mt-1.5 flex items-start gap-1.5 text-sm text-negative">
          <ErrorIcon />
          <span>{error}</span>
        </p>
      ) : null}
    </fieldset>
  );
}

function ErrorIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden className="mt-0.5 shrink-0">
      <circle cx="8" cy="8" r="7" fill="currentColor" />
      <path d="M8 4.25v4.5" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="8" cy="11.4" r="1" fill="#fff" />
    </svg>
  );
}
