"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Landmark,
  Power,
  Settings as SettingsIcon,
  ShieldCheck,
  Smartphone,
  Trash2,
} from "lucide-react";
import type { PaymentAccount, PaymentSettings } from "@/lib/types";
import { useAdminStore } from "@/components/admin/admin-store";
import { AdminPageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Field, Input, Textarea, CheckboxRow } from "@/components/ui/field";
import { Badge } from "@/components/ui/badge";
import { toMajor, toMinor } from "@/lib/money";
import { usableMethods } from "@/lib/data/mappers";

function looksDemo(a: PaymentAccount): boolean {
  return (
    /demo|sample|example|placeholder/i.test(a.accountHolder) ||
    /^[0\s-]*$/.test(a.accountNumber) ||
    /demo/i.test(a.accountNumber)
  );
}

export default function AdminSettingsPage() {
  const { settings, updateSettings, hasDemoData, purgeDemoData, cleanupReceipts } =
    useAdminStore();
  const [draft, setDraft] = useState<PaymentSettings>(settings);
  const [wrapFeeInput, setWrapFeeInput] = useState(String(toMajor(settings.wrapFee)));
  const [saving, setSaving] = useState(false);
  const [purgeOpen, setPurgeOpen] = useState(false);
  const [purging, setPurging] = useState(false);
  const [cleaning, setCleaning] = useState(false);
  const [openConfirm, setOpenConfirm] = useState(false);

  // Re-sync when the saved settings change (after save or refresh).
  useEffect(() => {
    setDraft(settings);
    setWrapFeeInput(String(toMajor(settings.wrapFee)));
  }, [settings]);

  const setAccount =
    (key: "telebirr" | "cbe") => (patch: Partial<PaymentAccount>) =>
      setDraft((d) => ({ ...d, [key]: { ...d[key], ...patch } }));

  const dirty =
    JSON.stringify({ ...draft, wrapFee: 0 }) !== JSON.stringify({ ...settings, wrapFee: 0 }) ||
    wrapFeeInput !== String(toMajor(settings.wrapFee));

  const draftUsable = usableMethods(draft).length;
  const willOpenWithoutMethods = draft.orderingOpen && draftUsable === 0;

  const doSave = async () => {
    const fee = Number(wrapFeeInput);
    setSaving(true);
    await updateSettings({
      ...draft,
      wrapFee: Number.isNaN(fee) ? 0 : toMinor(Math.max(0, fee)),
    });
    setSaving(false);
    setOpenConfirm(false);
  };

  const save = () => {
    // Opening ordering is a significant change: confirm first.
    if (draft.orderingOpen && !settings.orderingOpen) setOpenConfirm(true);
    else void doSave();
  };

  const saveButton = (size: "md" | "lg") => (
    <Button size={size} onClick={save} loading={saving} disabled={!dirty}>
      {dirty ? "Save changes" : "All changes saved"}
    </Button>
  );

  return (
    <div>
      <AdminPageHeader
        title="Settings"
        description="Payment accounts, gift wrapping, ordering and site information."
        action={saveButton("md")}
      />

      <div className="space-y-6">
        <AccountCard
          icon={Smartphone}
          title="Telebirr"
          numberLabel="Telebirr number"
          prefix="tb"
          account={draft.telebirr}
          onChange={setAccount("telebirr")}
        />
        <AccountCard
          icon={Landmark}
          title="Commercial Bank of Ethiopia (CBE)"
          numberLabel="CBE account number"
          prefix="cbe"
          account={draft.cbe}
          onChange={setAccount("cbe")}
        />

        {/* Gift wrapping */}
        <Card icon={SettingsIcon} title="Gift wrapping">
          <div className="space-y-4">
            <CheckboxRow
              label="Offer gift wrapping"
              description="Allow students to request gift wrapping at checkout."
              checked={draft.wrapEnabled}
              onChange={(v) => setDraft((d) => ({ ...d, wrapEnabled: v }))}
            />
            <Field
              label="Gift wrapping fee (ETB)"
              htmlFor="wrap-fee"
              hint="Charged to the customer. Set to 0 for complimentary wrapping. Your own wrapping cost is set privately on the Finance page."
            >
              <Input
                id="wrap-fee"
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                value={wrapFeeInput}
                onChange={(e) => setWrapFeeInput(e.target.value)}
                disabled={!draft.wrapEnabled}
                className="w-40"
              />
            </Field>
          </div>
        </Card>

        {/* Ordering availability */}
        <Card icon={Power} title="Ordering availability">
          <CheckboxRow
            label="Ordering is open"
            description="When off, the storefront stays browsable but checkout is paused."
            checked={draft.orderingOpen}
            onChange={(v) => setDraft((d) => ({ ...d, orderingOpen: v }))}
          />
          {willOpenWithoutMethods && (
            <p className="mt-3 flex items-start gap-2 text-xs text-amber-800">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
              No payment method is enabled and configured, so customers will still see a
              “payment setup in progress” message instead of checkout.
            </p>
          )}
        </Card>

        {/* Site info */}
        <Card icon={SettingsIcon} title="Website information">
          <Field
            label="Site note"
            htmlFor="site-note"
            hint="A short note shown around the storefront (e.g. delivery info)."
          >
            <Textarea
              id="site-note"
              value={draft.siteNote}
              maxLength={400}
              onChange={(e) => setDraft((d) => ({ ...d, siteNote: e.target.value }))}
            />
          </Field>
        </Card>

        <div className="flex justify-end">{saveButton("lg")}</div>

        {/* Maintenance */}
        <Card icon={ShieldCheck} title="Data & privacy maintenance">
          <div className="space-y-5 text-sm">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-medium text-charcoal">Remove demonstration data</p>
                <p className="mt-0.5 text-xs text-charcoal/55">
                  Deletes every seeded demo product and demo order. Real orders and products you
                  created are never touched. Do this before launch.
                </p>
              </div>
              <Button
                variant="outline"
                onClick={() => setPurgeOpen(true)}
                disabled={!hasDemoData}
              >
                <Trash2 className="h-4 w-4" aria-hidden />
                {hasDemoData ? "Remove demo data" : "No demo data"}
              </Button>
            </div>
            <div className="flex flex-col gap-3 border-t hairline pt-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-medium text-charcoal">Delete abandoned receipts</p>
                <p className="mt-0.5 text-xs text-charcoal/55">
                  Removes receipt files uploaded more than 24 hours ago that never became an
                  order (for example, an abandoned checkout).
                </p>
              </div>
              <Button
                variant="outline"
                loading={cleaning}
                onClick={async () => {
                  setCleaning(true);
                  await cleanupReceipts();
                  setCleaning(false);
                }}
              >
                Clean up receipts
              </Button>
            </div>
          </div>
        </Card>
      </div>

      <ConfirmDialog
        open={openConfirm}
        onClose={() => !saving && setOpenConfirm(false)}
        onConfirm={() => void doSave()}
        loading={saving}
        title="Open ordering to customers?"
        description={
          draftUsable === 0
            ? "No payment method is ready yet, so customers will see a setup message instead of checkout until you enable and configure one."
            : `Customers will be able to place real orders and pay via ${usableMethods(draft)
                .map((m) => m.method)
                .join(" and ")}. Double-check the account details before continuing.`
        }
        confirmLabel="Open ordering"
      />

      <ConfirmDialog
        open={purgeOpen}
        onClose={() => !purging && setPurgeOpen(false)}
        onConfirm={async () => {
          setPurging(true);
          await purgeDemoData();
          setPurging(false);
          setPurgeOpen(false);
        }}
        loading={purging}
        title="Remove all demonstration data?"
        description="All seeded demo products and demo orders will be permanently deleted. This cannot be undone. Your real products, orders and settings are kept."
        confirmLabel="Remove demo data"
        danger
      />
    </div>
  );
}

function AccountCard({
  icon,
  title,
  numberLabel,
  prefix,
  account,
  onChange,
}: {
  icon: typeof SettingsIcon;
  title: string;
  numberLabel: string;
  prefix: string;
  account: PaymentAccount;
  onChange: (patch: Partial<PaymentAccount>) => void;
}) {
  const demo = looksDemo(account);
  const status = account.enabled && account.configured
    ? { tone: "success" as const, text: "Accepting payments" }
    : account.enabled
      ? { tone: "warning" as const, text: "Enabled — not confirmed" }
      : { tone: "muted" as const, text: "Off" };

  return (
    <Card icon={icon} title={title} badge={<Badge tone={status.tone}>{status.text}</Badge>}>
      {demo && (
        <p className="mb-4 flex items-start gap-2 rounded-lg border border-amber-300/70 bg-amber-50 p-3 text-xs text-amber-900">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
          These are demonstration details. Replace them with the real account before enabling
          this method — customers would otherwise send money to the wrong place.
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Account holder" htmlFor={`${prefix}-holder`}>
          <Input
            id={`${prefix}-holder`}
            value={account.accountHolder}
            maxLength={120}
            onChange={(e) => onChange({ accountHolder: e.target.value, configured: false })}
          />
        </Field>
        <Field label={numberLabel} htmlFor={`${prefix}-number`}>
          <Input
            id={`${prefix}-number`}
            value={account.accountNumber}
            maxLength={40}
            inputMode="numeric"
            onChange={(e) => onChange({ accountNumber: e.target.value, configured: false })}
          />
        </Field>
      </div>
      <Field label="Transfer instructions" htmlFor={`${prefix}-instr`} className="mt-4">
        <Textarea
          id={`${prefix}-instr`}
          value={account.instructions}
          maxLength={600}
          onChange={(e) => onChange({ instructions: e.target.value })}
        />
      </Field>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <CheckboxRow
          label="Show at checkout"
          description="Customers can choose this method."
          checked={account.enabled}
          onChange={(v) => onChange({ enabled: v })}
        />
        <CheckboxRow
          label="I confirm these are the real account details"
          description="Required before any order can use this method. Editing the holder or number clears this."
          checked={account.configured}
          onChange={(v) => onChange({ configured: v })}
        />
      </div>
    </Card>
  );
}

function Card({
  icon: Icon,
  title,
  badge,
  children,
}: {
  icon: typeof SettingsIcon;
  title: string;
  badge?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-charcoal/10 bg-white/60 p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-forest/8 text-forest">
          <Icon className="h-4 w-4" aria-hidden />
        </span>
        <h2 className="font-serif text-xl font-light text-forest-deep">{title}</h2>
        {badge && <span className="ml-auto">{badge}</span>}
      </div>
      {children}
    </section>
  );
}
