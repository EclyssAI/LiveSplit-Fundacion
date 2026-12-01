"use client";
import { useState, type FormEvent } from "react";
import { PLAN_INTEREST, SELLER_TYPES, type InterestRequest, type InterestResponse } from "@/contracts/api";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { cn } from "@/components/ui/cn";
import { getSource, track } from "@/lib/analytics";
import { BRAND_NAME } from "@/lib/brand";

type SellerType = (typeof SELLER_TYPES)[number];
type Plan = (typeof PLAN_INTEREST)[number];
type Consigns = InterestRequest["consigns"];

const SELLER_LABELS: Record<SellerType, string> = {
  cards_tcg: "Cards and TCG (sports, Pokémon)",
  sports_breaks: "Sports breaks",
  vintage_clothing: "Vintage and clothing",
  sneakers: "Sneakers",
  coins: "Coins",
  general: "General merchandise",
  other: "Something else",
};

const CONSIGN_OPTIONS: { value: Consigns; label: string }[] = [
  { value: "yes", label: "Yes" },
  { value: "sometimes", label: "Sometimes" },
  { value: "no", label: "No" },
];

const PLAN_LABELS: Record<Plan, string> = {
  monthly_9_99: "$9.99 a month",
  annual_99: "$99 a year",
  just_curious: "Just curious for now",
};

type FieldName = "email" | "sellerType" | "consigns" | "plan";

type Status =
  | { kind: "idle" }
  | { kind: "sending" }
  | { kind: "error"; message: string; field: FieldName | null; errors?: Partial<Record<FieldName, string>> }
  | { kind: "done"; email: string; position: number };

export function InterestForm() {
  const [email, setEmail] = useState("");
  // No preselected answers: defaults would bias the intent data the validation plan relies on.
  const [sellerType, setSellerType] = useState<SellerType | "">("");
  const [consigns, setConsigns] = useState<Consigns | "">("");
  const [plan, setPlan] = useState<Plan | "">("");
  const [website, setWebsite] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status.kind === "sending") return;
    track("pricing_cta_click", { location: "pricing_form", plan: plan || "none" });
    // Validate every field at once, then move focus to the first one that needs attention.
    const errors: Partial<Record<FieldName, string>> = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errors.email = "Enter a valid email address.";
    if (!sellerType) errors.sellerType = "Choose what you sell most.";
    if (!consigns) errors.consigns = "Tell us whether you sell for consignors.";
    if (!plan) errors.plan = "Pick the plan you'd consider (or \"Just curious\").";
    const first = (["email", "sellerType", "consigns", "plan"] as const).find((f) => errors[f]);
    if (first || !sellerType || !consigns || !plan) {
      setStatus({ kind: "error", field: first ?? null, message: (first && errors[first]) || "", errors });
      const form = e.currentTarget;
      requestAnimationFrame(() => form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus());
      return;
    }

    setStatus({ kind: "sending" });
    const body: InterestRequest = { email: email.trim(), sellerType, consigns, plan, website, source: `landing:${getSource()}`.slice(0, 60) };
    try {
      const res = await fetch("/api/interest", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json().catch(() => null)) as InterestResponse | null;
      if (data && data.ok) {
        track("interest_submitted", { plan, sellerType, consigns });
        setStatus({ kind: "done", email: email.trim(), position: data.position });
        return;
      }
      const message = data && !data.ok ? data.error : `Something went wrong (HTTP ${res.status}). Try again.`;
      const field = /email/i.test(message)
        ? "email"
        : /sellerType/.test(message)
          ? "sellerType"
          : /consigns/.test(message)
            ? "consigns"
            : /plan/.test(message)
              ? "plan"
              : null;
      setStatus({ kind: "error", message, field });
    } catch {
      setStatus({ kind: "error", field: null, message: "Couldn't reach the server. Check your connection and try again." });
    }
  }

  if (status.kind === "done") {
    return (
      <div data-testid="interest-success" role="status" className="mt-5 rounded-sm bg-kept-soft p-5 text-kept">
        <p className="type-heading text-xl">You&apos;re on the list.</p>
        <p className="mt-1 text-base text-ink">
          We&apos;ll email <strong className="font-[650] break-all">{status.email}</strong> once, when {BRAND_NAME} is
          ready.
          {status.position > 0 ? (
            <>
              {" "}
              You&apos;re number <span className="tnum font-[650]">{status.position}</span> on the early-access list.
            </>
          ) : null}
        </p>
      </div>
    );
  }

  const err = status.kind === "error" ? status : null;
  const fieldError = (f: FieldName) => err?.errors?.[f] ?? (err?.field === f ? err.message : null);

  return (
    <form data-testid="interest-form" noValidate onSubmit={onSubmit} className="mt-5 space-y-5">
      <Field label="Email" required error={fieldError("email")} help="Only used to tell you when it's ready.">
        {(ids) => (
          <Input
            {...ids}
            data-testid="interest-email"
            type="email"
            name="email"
            autoComplete="email"
            inputMode="email"
            placeholder="name@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        )}
      </Field>

      <Field label="What do you sell most?" required error={fieldError("sellerType")}>
        {(ids) => (
          <Select
            {...ids}
            name="sellerType"
            value={sellerType}
            onChange={(e) => setSellerType(e.target.value as SellerType)}
            required
          >
            <option value="" disabled>
              Choose one…
            </option>
            {SELLER_TYPES.map((t) => (
              <option key={t} value={t}>
                {SELLER_LABELS[t]}
              </option>
            ))}
          </Select>
        )}
      </Field>

      <RadioRow
        legend="Do you sell items for consignors?"
        name="consigns"
        options={CONSIGN_OPTIONS}
        value={consigns}
        onChange={setConsigns}
        error={fieldError("consigns")}
      />

      <RadioRow
        legend="Which plan would you consider?"
        name="plan"
        options={PLAN_INTEREST.map((p) => ({ value: p, label: PLAN_LABELS[p] }))}
        value={plan}
        onChange={setPlan}
        error={fieldError("plan")}
      />

      {/* Honeypot: hidden from people and assistive tech; bots that fill it are ignored by the server. */}
      <div aria-hidden className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden">
        <label htmlFor="interest-website">Website</label>
        <input
          id="interest-website"
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      {err && err.field === null && err.message ? (
        <p role="alert" className="flex items-start gap-1.5 text-sm text-negative">
          <ErrorIcon />
          <span>{err.message}</span>
        </p>
      ) : null}

      <div>
        <Button
          type="submit"
          variant="primary"
          data-testid="interest-submit"
          loading={status.kind === "sending"}
          loadingLabel="Joining…"
          className="w-full sm:w-auto"
        >
          Join the early-access list
        </Button>
        <p className="mt-2 text-sm text-ink-3">No card required. We&apos;ll email you once when it&apos;s ready.</p>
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
