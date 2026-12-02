"use client";
import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Button, buttonClasses } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { BRAND_NAME, PROPOSED_PRICE } from "@/lib/brand";
import { currentWorkspace, replaceWorkspace } from "@/lib/workspace-store";
import type { Workspace } from "@/core/types";

interface Me {
  ok: boolean;
  accounts: boolean;
  checkout: boolean;
  user: { id: string; email: string } | null;
  pro?: boolean;
  subscription?: { status: string; currentPeriodEnd: string | null; cancelAtPeriodEnd: boolean; hold: string | null; hasCustomer: boolean } | null;
}

const JSON_HEADERS = { "content-type": "application/json" };
async function post<T = { ok: boolean; error?: string; url?: string }>(url: string, body: unknown = {}, method = "POST"): Promise<T> {
  const res = await fetch(url, { method, headers: JSON_HEADERS, body: JSON.stringify(body) });
  return ((await res.json().catch(() => null)) ?? { ok: false, error: `Something went wrong (HTTP ${res.status}).` }) as T;
}
const fmtDate = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) : "";

/**
 * Create account → Subscribe (Stripe Checkout) → access confirmed by webhook → workspace → Manage subscription.
 * The success page never unlocks anything: it only polls the server until the verified webhook has been processed.
 */
export function AccountPanel({ accountsOpen }: { accountsOpen: boolean }) {
  const [me, setMe] = useState<Me | null>(null);
  const [waiting, setWaiting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const res = await fetch("/api/auth/me", { cache: "no-store" });
    const data = (await res.json().catch(() => null)) as Me | null;
    setMe(data);
    return data;
  }, []);

  useEffect(() => {
    if (!accountsOpen) return;
    const params = new URLSearchParams(window.location.search);
    const fromCheckout = params.get("checkout");
    let stop = false;
    void (async () => {
      const first = await refresh();
      if (fromCheckout === "cancelled") setNotice("Checkout was cancelled. Nothing was charged.");
      if (fromCheckout !== "success" || first?.pro) return;
      setWaiting(true);
      for (let i = 0; i < 30 && !stop; i++) {
        await new Promise((r) => setTimeout(r, 2000));
        if ((await refresh())?.pro) break;
      }
      setWaiting(false);
    })();
    return () => {
      stop = true;
    };
  }, [accountsOpen, refresh]);

  if (!accountsOpen || (me && !me.accounts)) {
    return (
      <div data-testid="accounts-closed" className="space-y-3">
        <p>
          Accounts and {BRAND_NAME} Pro aren&apos;t open yet. Nothing can be bought here today, and no card is needed for the demo.
        </p>
        <p>
          <Link href="/app" className={buttonClasses("primary")}>
            Try the live demo
          </Link>
        </p>
      </div>
    );
  }
  if (!me) return <p role="status">Loading your account…</p>;
  if (!me.user) return <AuthForm onDone={refresh} />;

  const sub = me.subscription;
  return (
    <div data-testid="account-panel" className="space-y-6">
      <p>
        Signed in as <strong className="break-all">{me.user.email}</strong>.
      </p>
      {notice ? <p role="status">{notice}</p> : null}
      {me.pro ? (
        <ProSection sub={sub ?? null} />
      ) : waiting ? (
        <p role="status" data-testid="checkout-waiting" className="rounded-sm bg-sunken p-4">
          Payment submitted. We&apos;re waiting for Stripe to confirm it — this usually takes a few seconds. Access unlocks only after confirmation.
        </p>
      ) : (
        <SubscribeSection me={me} />
      )}
      <Button
        variant="quiet"
        onClick={async () => {
          await post("/api/auth/logout");
          await refresh();
        }}
      >
        Log out
      </Button>
    </div>
  );
}

function SubscribeSection({ me }: { me: Me }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sub = me.subscription;
  const problem =
    sub?.hold === "dispute"
      ? "Access is paused while a payment dispute is open."
      : sub?.hold === "refunded"
        ? "Your last payment was refunded, so Pro access has ended."
        : sub?.status === "past_due" || sub?.status === "unpaid"
          ? "Your last renewal payment failed. Update your card to restore access."
          : null;
  return (
    <section className="space-y-3">
      <h2>Subscribe to {BRAND_NAME} Pro</h2>
      <p>
        {PROPOSED_PRICE}/month, billed monthly in USD through Stripe. Renews automatically; cancel anytime and keep access until the end of the
        paid month.
      </p>
      {problem ? (
        <p role="alert" className="text-negative">
          {problem}
        </p>
      ) : null}
      {problem && sub?.hasCustomer ? (
        <PortalButton />
      ) : me.checkout ? (
        <Button
          variant="primary"
          data-testid="subscribe"
          loading={busy}
          loadingLabel="Opening Stripe…"
          onClick={async () => {
            setBusy(true);
            setError(null);
            const r = await post("/api/billing/checkout");
            if (r.ok && r.url) return window.location.assign(r.url);
            setError(r.error ?? "Couldn't start checkout.");
            setBusy(false);
          }}
        >
          Subscribe to {BRAND_NAME} Pro
        </Button>
      ) : (
        <p data-testid="checkout-disabled" className="rounded-sm bg-sunken p-4">
          Subscriptions aren&apos;t on sale yet. We&apos;ll open them only after real Whatnot files are fully supported. Nothing is charged today.
        </p>
      )}
      {error ? <p role="alert" className="text-negative">{error}</p> : null}
    </section>
  );
}

function ProSection({ sub }: { sub: Me["subscription"] | null }) {
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <section data-testid="pro-active" className="space-y-3">
      <h2>{BRAND_NAME} Pro is active</h2>
      <p>
        {sub?.cancelAtPeriodEnd
          ? `Cancelled — access continues until ${fmtDate(sub.currentPeriodEnd)}.`
          : `Renews on ${fmtDate(sub?.currentPeriodEnd)}.`}
      </p>
      <div className="flex flex-wrap gap-2">
        <Link href="/app" className={buttonClasses("primary")}>
          Access your workspace
        </Link>
        <Button
          onClick={async () => {
            const r = await post("/api/workspace", currentWorkspace(), "PUT");
            setMsg(r.ok ? "Workspace saved to your account." : (r.error ?? "Couldn't save."));
          }}
        >
          Save this browser&apos;s workspace
        </Button>
        <Button
          onClick={async () => {
            const res = await fetch("/api/workspace", { cache: "no-store" });
            const r = (await res.json().catch(() => null)) as { ok: boolean; workspace: Workspace | null; error?: string } | null;
            if (!r?.ok) return setMsg(r?.error ?? "Couldn't load.");
            if (!r.workspace) return setMsg("Nothing saved to your account yet.");
            if (!window.confirm("Replace the workspace in this browser with the one saved to your account?")) return;
            replaceWorkspace(r.workspace);
            setMsg("Loaded your saved workspace.");
          }}
        >
          Load saved workspace
        </Button>
        <PortalButton />
      </div>
      {msg ? <p role="status">{msg}</p> : null}
    </section>
  );
}

function PortalButton() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <>
      <Button
        data-testid="manage-subscription"
        loading={busy}
        loadingLabel="Opening Stripe…"
        onClick={async () => {
          setBusy(true);
          const r = await post("/api/billing/portal");
          if (r.ok && r.url) return window.location.assign(r.url);
          setError(r.error ?? "Couldn't open the billing portal.");
          setBusy(false);
        }}
      >
        Manage subscription
      </Button>
      {error ? <p role="alert" className="text-negative">{error}</p> : null}
    </>
  );
}

function AuthForm({ onDone }: { onDone: () => Promise<unknown> }) {
  const [mode, setMode] = useState<"signup" | "login">("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    const r = await post(`/api/auth/${mode}`, { email: email.trim(), password });
    if (r.ok) await onDone();
    else setError(r.error ?? "Something went wrong.");
    setBusy(false);
  }

  return (
    <form data-testid="auth-form" noValidate onSubmit={onSubmit} className="space-y-5">
      <h2>{mode === "signup" ? "Create your account" : "Log in"}</h2>
      <Field label="Email" required>
        {(ids) => <Input {...ids} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />}
      </Field>
      <Field label="Password" required help={mode === "signup" ? "At least 10 characters." : undefined}>
        {(ids) => (
          <Input
            {...ids}
            type="password"
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        )}
      </Field>
      {error ? <p role="alert" className="text-negative">{error}</p> : null}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" variant="primary" loading={busy} loadingLabel="Please wait…">
          {mode === "signup" ? "Create account" : "Log in"}
        </Button>
        <Button type="button" variant="quiet" onClick={() => setMode(mode === "signup" ? "login" : "signup")}>
          {mode === "signup" ? "I already have an account" : "Create an account instead"}
        </Button>
      </div>
    </form>
  );
}
