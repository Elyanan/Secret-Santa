"use client";

import { useState } from "react";
import { Check, Copy, Landmark, Smartphone } from "lucide-react";
import type { PaymentMethod, PaymentSettings } from "@/lib/types";
import { formatETB } from "@/lib/money";
import { cn } from "@/lib/utils";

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
  // Only methods the administrator has enabled AND confirmed as real.
  const usable = [settings.telebirr, settings.cbe].filter((a) => a.enabled && a.configured);
  const account = usable.find((a) => a.method === value) ?? null;

  return (
    <div>
      <div className={cn("grid gap-3", usable.length > 1 && "sm:grid-cols-2")}>
        {usable.some((a) => a.method === "Telebirr") && (
          <MethodOption
            active={value === "Telebirr"}
            onClick={() => onChange("Telebirr")}
            icon={<Smartphone className="h-5 w-5" aria-hidden />}
            title="Telebirr"
            subtitle="Mobile money transfer"
          />
        )}
        {usable.some((a) => a.method === "CBE") && (
          <MethodOption
            active={value === "CBE"}
            onClick={() => onChange("CBE")}
            icon={<Landmark className="h-5 w-5" aria-hidden />}
            title="CBE"
            subtitle="Commercial Bank of Ethiopia"
          />
        )}
      </div>

      {account && (
        <div className="mt-4 animate-fade-in rounded-xl border border-forest/15 bg-forest/5 p-5">
          <dl className="space-y-3 text-sm">
            <Row label="Account holder" value={account.accountHolder} />
            <CopyRow
              label={value === "Telebirr" ? "Telebirr number" : "CBE account number"}
              value={account.accountNumber}
            />
            <div className="flex items-center justify-between border-t border-forest/10 pt-3">
              <dt className="text-charcoal/60">Amount to transfer</dt>
              <dd className="font-serif text-lg font-medium text-forest-deep">
                {formatETB(total)}
              </dd>
            </div>
          </dl>
          <p className="mt-4 rounded-lg bg-white/60 p-3 text-xs leading-relaxed text-charcoal/70">
            {account.instructions}
          </p>
        </div>
      )}
    </div>
  );
}

function MethodOption({
  active,
  onClick,
  icon,
  title,
  subtitle,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  title: string;
  subtitle: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "flex items-center gap-3 rounded-xl border p-4 text-left transition-colors",
        active
          ? "border-forest bg-forest/5 ring-1 ring-forest"
          : "border-charcoal/15 bg-white/50 hover:border-forest/40",
      )}
    >
      <span
        className={cn(
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
          active ? "bg-forest text-ivory" : "bg-charcoal/5 text-charcoal",
        )}
      >
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-charcoal">{title}</span>
        <span className="block truncate text-xs text-charcoal/55">{subtitle}</span>
      </span>
      {active && <Check className="ml-auto h-4 w-4 text-forest" aria-hidden />}
    </button>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="text-charcoal/60">{label}</dt>
      <dd className="text-right font-medium text-charcoal">{value}</dd>
    </div>
  );
}

function CopyRow({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value.replace(/\s/g, ""));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="text-charcoal/60">{label}</dt>
      <dd className="flex items-center gap-2">
        <span className="font-mono font-medium tracking-wide text-charcoal">
          {value}
        </span>
        <button
          type="button"
          onClick={copy}
          aria-label={`Copy ${label}`}
          className="inline-flex items-center gap-1 rounded-full border border-forest/25 px-2.5 py-1 text-xs font-medium text-forest transition-colors hover:bg-forest hover:text-ivory"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3" aria-hidden /> Copied
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" aria-hidden /> Copy
            </>
          )}
        </button>
      </dd>
    </div>
  );
}
