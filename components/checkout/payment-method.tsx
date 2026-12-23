"use client";

import { Check } from "lucide-react";
import type { PaymentAccount, PaymentMethod, PaymentSettings } from "@/lib/types";
import { CopyButton } from "@/components/ui/copy-button";
import { usableMethods } from "@/lib/data/mappers";
import { formatETB } from "@/lib/money";
import { cn } from "@/lib/utils";

const LOOK: Record<PaymentMethod, { name: string; kind: string; number: string; head: string; ring: string }> = {
  Telebirr: {
    name: "telebirr",
    kind: "Mobile money transfer",
    number: "Telebirr number",
    head: "bg-[#0B63AF]",
    ring: "border-[#0B63AF]",
  },
  CBE: {
    name: "CBE",
    kind: "Commercial Bank of Ethiopia",
    number: "CBE account number",
    head: "bg-[#6B1F7C]",
    ring: "border-[#6B1F7C]",
  },
};

/** Every usable method is shown in full: nothing to open before paying. */
export function PaymentMethodPicker({
  settings,
  total,
  value,
  onChange,
}: {
  settings: PaymentSettings;
  total: number;
  value: PaymentMethod | null;
  onChange: (method: PaymentMethod) => void;
}) {
  const usable = usableMethods(settings);
  return (
    <div role="radiogroup" aria-label="Payment method" className={cn("grid gap-4", usable.length > 1 && "xl:grid-cols-2")}>
      {usable.map((account) => (
        <MethodCard
          key={account.method}
          account={account}
          total={total}
          active={value === account.method}
          onSelect={() => onChange(account.method)}
        />
      ))}
    </div>
  );
}

function MethodCard({
  account,
  total,
  active,
  onSelect,
}: {
  account: PaymentAccount;
  total: number;
  active: boolean;
  onSelect: () => void;
}) {
  const look = LOOK[account.method];
  return (
    <div
      className={cn(
        "relative flex flex-col overflow-hidden rounded-2xl border-2 bg-white transition duration-200",
        active ? cn(look.ring, "shadow-lift") : "border-charcoal/15 hover:border-charcoal/35",
      )}
    >
      <label className={cn("flex cursor-pointer items-center gap-3 px-4 py-3 text-white", look.head)}>
        {/* The label covers the whole card, so tapping anywhere selects it. */}
        <input
          type="radio"
          name="payment-method"
          value={account.method}
          checked={active}
          onChange={onSelect}
          className="peer sr-only"
        />
        <span aria-hidden className="absolute inset-0 rounded-[0.9rem] peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:-outline-offset-2 peer-focus-visible:outline-champagne" />
        <span className="min-w-0 flex-1">
          <span className="block text-xl font-bold leading-tight tracking-tight">{look.name}</span>
          <span className="block text-sm text-white/90">{look.kind}</span>
        </span>
        <span
          aria-hidden
          className={cn(
            "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-white",
            active && "bg-white text-forest",
          )}
        >
          {active && <Check className="pop h-4 w-4" strokeWidth={3} />}
        </span>
      </label>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <dl className="space-y-3">
          <div>
            <dt className="text-sm text-charcoal/75">Account name</dt>
            <dd className="text-lg font-semibold leading-snug">{account.accountHolder}</dd>
          </div>
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div className="min-w-0">
              <dt className="text-sm text-charcoal/75">{look.number}</dt>
              <dd className="relative z-10 select-all break-all text-xl font-bold tabular-nums tracking-wide">
                {account.accountNumber}
              </dd>
            </div>
            <CopyButton value={account.accountNumber.replace(/\s/g, "")} label={look.number} />
          </div>
          <div className="flex items-baseline justify-between gap-3 rounded-xl bg-champagne/20 px-3 py-2.5">
            <dt className="font-medium">Send exactly</dt>
            <dd className="text-lg font-bold tabular-nums text-cranberry">{formatETB(total)}</dd>
          </div>
        </dl>
        {account.instructions && <p className="text-sm leading-relaxed text-charcoal/80">{account.instructions}</p>}
      </div>
    </div>
  );
}
