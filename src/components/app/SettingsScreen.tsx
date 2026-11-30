"use client";
import { useState, type FormEvent } from "react";
import { bpsToPercentString, DEFAULT_FEE_MODEL, parseMoney, type FeeModel } from "@/core";
import { AffixInput, Button, Dialog, Field, Input, MoneyValue, Select, useToast } from "@/components/ui";
import { actions, resetWorkspace, useWorkspace } from "@/lib/workspace-store";
import { PageHeader, PageSkeleton, Panel } from "./AppShell";
import { plural } from "./format";
import { SHOP_NAME_KEY } from "./StatementScreen";

function pctToBps(raw: string): number | null {
  const s = raw.trim().replace(/%$/, "");
  const m = /^(\d{1,3})(?:\.(\d{1,2}))?$/.exec(s);
  if (!m) return null;
  const bps = Number(m[1]) * 100 + Number(((m[2] ?? "") + "00").slice(0, 2));
  return bps <= 10_000 ? bps : null;
}
const pctText = (bps: number) => bpsToPercentString(bps).replace("%", "");

function FeeModelForm({ model, estimate }: { model: FeeModel; estimate: boolean }) {
  const toast = useToast();
  const [commission, setCommission] = useState(pctText(model.commissionBps));
  const [processing, setProcessing] = useState(pctText(model.processingBps));
  const [fixed, setFixed] = useState((model.processingFixedCents / 100).toFixed(2));
  const [errors, setErrors] = useState<Record<string, string>>({});

  function save(e: FormEvent) {
    e.preventDefault();
    const c = pctToBps(commission);
    const p = pctToBps(processing);
    const f = parseMoney(fixed);
    const errs: Record<string, string> = {};
    if (c === null) errs.c = "Enter a percent from 0 to 100.";
    if (p === null) errs.p = "Enter a percent from 0 to 100.";
    if (f === undefined || f === null || f < 0) errs.f = "Enter an amount like 0.30.";
    setErrors(errs);
    if (c === null || p === null || f === undefined || f === null || f < 0) return;
    const isDefault = c === DEFAULT_FEE_MODEL.commissionBps && p === DEFAULT_FEE_MODEL.processingBps && f === DEFAULT_FEE_MODEL.processingFixedCents;
    const label = isDefault
      ? DEFAULT_FEE_MODEL.label
      : `Your estimate: ${bpsToPercentString(c)} commission + ${bpsToPercentString(p)} + $${(f / 100).toFixed(2)} processing per order.`;
    const r = actions.updateSettings({ feeModel: { commissionBps: c, processingBps: p, processingFixedCents: f, label } });
    toast(r.ok ? { message: "Fee estimate saved" } : { message: r.error, tone: "error" });
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-5">
      <label className="flex items-start gap-3 text-base">
        <input
          type="checkbox"
          className="mt-1 size-4 accent-ink"
          checked={estimate}
          onChange={(e) => {
            const r = actions.updateSettings({ estimateMissingFees: e.target.checked });
            toast(r.ok ? { message: e.target.checked ? "Missing fees will be estimated" : "Missing fees are left at $0 and flagged" } : { message: r.error, tone: "error" });
          }}
        />
        <span>
          <span className="type-label">Estimate fees when my file has none</span>
          <span className="block text-sm text-ink-3">Estimated amounts are always marked &ldquo;Estimated&rdquo;. Fees in your file are always used first.</span>
        </span>
      </label>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Commission" help="On the item price." error={errors.c}>
          {(ids) => <AffixInput {...ids} suffix="%" value={commission} onChange={(e) => setCommission(e.target.value)} />}
        </Field>
        <Field label="Payment processing" help="On item + shipping + tax." error={errors.p}>
          {(ids) => <AffixInput {...ids} suffix="%" value={processing} onChange={(e) => setProcessing(e.target.value)} />}
        </Field>
        <Field label="Fixed per order" error={errors.f}>
          {(ids) => <AffixInput {...ids} prefix="$" value={fixed} onChange={(e) => setFixed(e.target.value)} />}
        </Field>
      </div>
      <p className="max-w-[70ch] text-sm text-ink-2">
        <span className="type-label text-ink">In use: </span>
        {model.label}
      </p>
      <div className="flex flex-wrap gap-3">
        <Button type="submit" variant="primary">
          Save fee estimate
        </Button>
        <Button
          onClick={() => {
            setCommission(pctText(DEFAULT_FEE_MODEL.commissionBps));
            setProcessing(pctText(DEFAULT_FEE_MODEL.processingBps));
            setFixed((DEFAULT_FEE_MODEL.processingFixedCents / 100).toFixed(2));
            const r = actions.updateSettings({ feeModel: DEFAULT_FEE_MODEL });
            toast(r.ok ? { message: "Fee estimate reset to default" } : { message: r.error, tone: "error" });
          }}
        >
          Use default
        </Button>
      </div>
    </form>
  );
}

function ExpenseForm({ shows }: { shows: string[] }) {
  const toast = useToast();
  const [label, setLabel] = useState("");
  const [amount, setAmount] = useState("");
  const [show, setShow] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [amountErr, setAmountErr] = useState<string | null>(null);
  return (
    <form
      className="grid gap-4 sm:grid-cols-[1.5fr_9rem_1.2fr_auto] sm:items-start"
      aria-label="Add expense"
      onSubmit={(e) => {
        e.preventDefault();
        const cents = parseMoney(amount);
        if (cents === undefined || cents === null || cents <= 0) {
          setAmountErr("Enter an amount more than $0.");
          return;
        }
        setAmountErr(null);
        const r = actions.addExpense({ label, amount: cents, show: show || null });
        if (!r.ok) {
          setErr(r.error);
          return;
        }
        setErr(null);
        toast({ message: `Added ${label.trim()}` });
        setLabel("");
        setAmount("");
      }}
    >
      <Field label="What it was" error={err}>
        {(ids) => <Input {...ids} value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Penny sleeves" />}
      </Field>
      <Field label="Amount" error={amountErr}>
        {(ids) => <AffixInput {...ids} prefix="$" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" />}
      </Field>
      <Field label="Show">
        {(ids) => (
          <Select {...ids} value={show} onChange={(e) => setShow(e.target.value)}>
            <option value="">Whole period</option>
            {shows.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <div className="flex sm:pt-[26px]">
        <Button type="submit" className="w-full sm:w-auto">
          Add expense
        </Button>
      </div>
    </form>
  );
}

function ShopName() {
  const toast = useToast();
  const [name, setName] = useState(() => {
    try {
      return localStorage.getItem(SHOP_NAME_KEY) ?? "";
    } catch {
      return "";
    }
  });
  return (
    <form
      className="flex flex-col gap-3 sm:flex-row sm:items-end"
      onSubmit={(e) => {
        e.preventDefault();
        try {
          localStorage.setItem(SHOP_NAME_KEY, name.trim().slice(0, 80));
          toast({ message: "Shop name saved" });
        } catch {
          toast({ message: "Couldn't save in this browser.", tone: "error" });
        }
      }}
    >
      <Field label="Shop name on statements" help="Printed on PDF statements: “from {shop name}”." className="sm:w-80">
        {(ids) => <Input {...ids} value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="e.g. Corner Slab Co." />}
      </Field>
      <Button type="submit" className="sm:mb-[26px]">
        Save name
      </Button>
    </form>
  );
}

export function SettingsScreen() {
  const { ready, workspace, ledger } = useWorkspace();
  const toast = useToast();
  const [confirmReset, setConfirmReset] = useState(false);

  if (!ready) return <PageSkeleton />;
  const nameOfShow = new Set(ledger.byShow.map((s) => s.show));

  return (
    <>
      <PageHeader title="Settings" />
      <div className="flex max-w-[52rem] flex-col gap-6">
        <Panel title="Fee estimate" id="fees">
          <p className="mb-5 max-w-[70ch] text-base text-ink-2">
            Only used for rows where your file has no fee columns, like a hand-made spreadsheet. Default: Whatnot&rsquo;s US Standard tier for most
            categories (8% commission, 2.9% + $0.30 processing). Tiers, category rates and promotions differ, so check estimates against your
            statement.
          </p>
          <FeeModelForm
            key={`${workspace.settings.feeModel.commissionBps}-${workspace.settings.feeModel.processingBps}-${workspace.settings.feeModel.processingFixedCents}`}
            model={workspace.settings.feeModel}
            estimate={workspace.settings.estimateMissingFees}
          />
        </Panel>

        <Panel title="Expenses" id="expenses">
          <p className="mb-4 max-w-[70ch] text-base text-ink-2">Supplies, giveaway shipping, grading or anything else not in your file. Deducted from what you kept.</p>
          {workspace.expenses.length ? (
            <ul className="mb-5 flex flex-col divide-y divide-line rounded-sm border border-line">
              {workspace.expenses.map((e) => (
                <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 px-3 py-2.5">
                  <div className="min-w-0">
                    <p className="text-base">{e.label}</p>
                    <p className="text-sm text-ink-3">{e.show && nameOfShow.has(e.show) ? e.show : e.show ?? "Whole period"}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <MoneyValue cents={e.amount} deduction tone="ink-2" />
                    <Button
                      size="sm"
                      variant="quiet"
                      onClick={() => {
                        const r = actions.removeExpense(e.id);
                        toast(
                          r.ok
                            ? { message: `Removed ${e.label}`, action: { label: "Undo", onClick: () => actions.addExpense({ label: e.label, amount: e.amount, show: e.show }) } }
                            : { message: r.error, tone: "error" },
                        );
                      }}
                    >
                      Remove
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mb-5 text-base text-ink-3">No expenses yet.</p>
          )}
          <ExpenseForm shows={ledger.byShow.map((s) => s.show)} />
        </Panel>

        <Panel title="Statements" id="statements">
          <ShopName />
        </Panel>

        <Panel title="Your data" id="data">
          <ul className="mb-5 flex max-w-[70ch] list-disc flex-col gap-1.5 pl-5 text-base text-ink-2">
            <li>Your files are read in this browser. Sales are saved in this browser&rsquo;s storage, not on a server.</li>
            <li>Only mapped columns are kept. Buyer names, states and other unmapped columns are dropped at import.</li>
            <li>We never move money. Payouts you record here are notes for your statements.</li>
          </ul>
          <p className="mb-4 text-base text-ink-2">
            This workspace holds {plural(workspace.imports.length, "import")}, {plural(workspace.lines.length, "sale")} and {plural(workspace.consignors.length, "consignor")}.
          </p>
          <Button variant="secondary" className="border-negative text-negative hover:bg-negative-soft" onClick={() => setConfirmReset(true)}>
            Clear workspace
          </Button>
        </Panel>
      </div>

      <Dialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title="Clear this workspace?"
        description="Every import, consignor, payout, cost and expense in this browser is deleted. Export statements first if you need them. This can't be undone."
        actions={
          <>
            <Button onClick={() => setConfirmReset(false)}>Keep workspace</Button>
            <Button
              variant="destructive"
              data-testid="confirm-reset"
              onClick={() => {
                resetWorkspace();
                setConfirmReset(false);
                toast({ message: "Workspace cleared" });
              }}
            >
              Clear workspace
            </Button>
          </>
        }
      />
    </>
  );
}
