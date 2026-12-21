"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Clock, Gift, Lock, TrendingUp, Undo2, Wallet } from "lucide-react";
import { useAdminStore } from "@/components/admin/admin-store";
import { AdminPageHeader, DemoNote } from "@/components/admin/page-header";
import { Input } from "@/components/ui/field";
import { formatETB, toMajor, toMinor } from "@/lib/money";
import { computeFinance } from "@/lib/finance";

export default function AdminFinancePage() {
  const { orders, products, setProductCost, wrapUnitCost, updateWrapUnitCost } = useAdminStore();
  const [draftCosts, setDraftCosts] = useState<Record<string, string>>({});
  const [wrapDraft, setWrapDraft] = useState<string | null>(null);

  const f = useMemo(
    () => computeFinance(orders, products, wrapUnitCost),
    [orders, products, wrapUnitCost],
  );
  const margin = f.revenue > 0 ? Math.round((f.profit / f.revenue) * 100) : 0;

  // Units sold (confirmed, not cancelled) per product, to prioritise missing costs.
  const soldById = useMemo(() => {
    const m = new Map<string, number>();
    for (const o of orders) {
      if (o.paymentStatus !== "Confirmed" || o.fulfillmentStatus === "Cancelled") continue;
      for (const i of o.items) m.set(i.productId, (m.get(i.productId) ?? 0) + i.quantity);
    }
    return m;
  }, [orders]);

  const rows = useMemo(
    () =>
      products
        .filter((p) => !p.archivedAt || soldById.has(p.id))
        .sort((a, b) => (soldById.get(b.id) ?? 0) - (soldById.get(a.id) ?? 0)),
    [products, soldById],
  );

  const parseMajor = (raw: string): number | null | "invalid" => {
    if (raw.trim() === "") return null;
    const n = Number(raw);
    if (Number.isNaN(n) || n < 0 || n > 1_000_000) return "invalid";
    return toMinor(n);
  };

  const commitCost = async (id: string, raw: string) => {
    const current = products.find((p) => p.id === id)?.cost ?? null;
    const next = parseMajor(raw);
    if (next !== "invalid" && next !== current) await setProductCost(id, next);
    setDraftCosts((prev) => {
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
  };

  const commitWrap = async () => {
    if (wrapDraft === null) return;
    const next = parseMajor(wrapDraft);
    if (next !== "invalid" && (next ?? 0) !== wrapUnitCost) await updateWrapUnitCost(next ?? 0);
    setWrapDraft(null);
  };

  return (
    <div>
      <AdminPageHeader
        title="Internal finance"
        description="Confirmed revenue, product costs and estimated profit."
      />

      <p className="mb-6 flex items-center gap-2 rounded-lg border border-forest/20 bg-forest/5 px-4 py-2.5 text-xs text-forest">
        <Lock className="h-3.5 w-3.5" aria-hidden />
        Private — administrator only. These figures are never shown publicly. Only payments you
        have confirmed count as revenue.
      </p>
      <DemoNote />

      {f.incomplete && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-300/70 bg-amber-50/80 p-4 text-sm text-amber-900" role="status">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <p>
            <strong className="font-semibold">Profit is incomplete.</strong> {f.unitsMissingCost}{" "}
            sold {f.unitsMissingCost === 1 ? "unit has" : "units have"} no cost recorded (
            {f.productsMissingCost.join(", ")}). Enter their costs below for an accurate figure.
          </p>
        </div>
      )}

      {/* Summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        <SummaryCard
          label="Confirmed revenue"
          value={formatETB(f.revenue)}
          sub={`${f.confirmedOrders} confirmed ${f.confirmedOrders === 1 ? "order" : "orders"}${f.wrapRevenue > 0 ? ` · incl. ${formatETB(f.wrapRevenue)} wrapping` : ""}`}
          icon={Wallet}
        />
        <SummaryCard
          label="Known costs"
          value={formatETB(f.productCost + f.wrapCost)}
          sub={`Products ${formatETB(f.productCost)}${f.wrapCost > 0 ? ` · wrapping ${formatETB(f.wrapCost)}` : ""}`}
          icon={Gift}
        />
        <div className="rounded-2xl bg-forest p-5 text-ivory">
          <TrendingUp className="h-5 w-5 text-champagne" aria-hidden />
          <p className="mt-3 font-serif text-3xl font-light">
            {formatETB(f.profit)}
            {f.incomplete && <span className="ml-1 align-top text-base text-champagne">*</span>}
          </p>
          <p className="mt-0.5 text-xs text-ivory/70">
            Estimated profit · {margin}% margin
            {f.incomplete && " · *missing some costs"}
          </p>
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <SummaryCard
          label="Awaiting verification (not counted)"
          value={formatETB(f.pendingAmount)}
          sub="Becomes revenue only after you approve the payment"
          icon={Clock}
        />
        <SummaryCard
          label="Paid but cancelled (not counted)"
          value={formatETB(f.cancelledPaidAmount)}
          sub={`${f.cancelledPaidOrders} order${f.cancelledPaidOrders === 1 ? "" : "s"} — may need refunding`}
          icon={Undo2}
        />
      </div>

      {/* Wrapping cost */}
      <div className="mt-8 flex flex-col gap-3 rounded-2xl border border-charcoal/10 bg-white/60 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-serif text-lg font-light text-forest-deep">Gift wrapping cost</h2>
          <p className="mt-0.5 text-xs text-charcoal/50">
            Your cost of materials per wrapped order (private). Used in the profit estimate.
          </p>
        </div>
        <Input
          type="number"
          min="0"
          step="0.01"
          inputMode="decimal"
          value={wrapDraft ?? (wrapUnitCost ? String(toMajor(wrapUnitCost)) : "")}
          placeholder="0.00"
          onChange={(e) => setWrapDraft(e.target.value)}
          onBlur={() => void commitWrap()}
          onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
          className="w-32 py-1.5"
          aria-label="Wrapping cost per order (ETB)"
        />
      </div>

      {/* Cost table */}
      <div className="mt-6 overflow-hidden rounded-2xl border border-charcoal/10 bg-white/60">
        <div className="border-b hairline px-5 py-4">
          <h2 className="font-serif text-xl font-light text-forest-deep">Product costs</h2>
          <p className="mt-1 text-xs text-charcoal/50">
            Enter what each product costs the club. Leave blank if unknown. Saved when you leave
            the field.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b hairline text-left text-xs uppercase tracking-wideish text-charcoal/45">
                <th className="px-5 py-3 font-medium">Product</th>
                <th className="px-5 py-3 font-medium">Price</th>
                <th className="px-5 py-3 font-medium">Cost (ETB)</th>
                <th className="hidden px-5 py-3 font-medium sm:table-cell">Sold</th>
                <th className="hidden px-5 py-3 font-medium sm:table-cell">Margin</th>
              </tr>
            </thead>
            <tbody className="divide-y hairline">
              {rows.map((p) => {
                const sold = soldById.get(p.id) ?? 0;
                const unitMargin =
                  p.cost != null && p.price > 0
                    ? `${Math.round(((p.price - p.cost) / p.price) * 100)}%`
                    : "—";
                const draft = draftCosts[p.id];
                const shownValue =
                  draft !== undefined ? draft : p.cost != null ? String(toMajor(p.cost)) : "";
                const missing = p.cost == null && sold > 0;
                return (
                  <tr key={p.id} className={missing ? "bg-amber-50/60" : undefined}>
                    <td className="px-5 py-3 text-charcoal">
                      {p.name}
                      {p.archivedAt && <span className="ml-1.5 text-xs text-charcoal/40">(archived)</span>}
                    </td>
                    <td className="px-5 py-3 tabular-nums text-charcoal/70">{formatETB(p.price)}</td>
                    <td className="px-5 py-3">
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        inputMode="decimal"
                        value={shownValue}
                        placeholder={missing ? "Needed" : "—"}
                        invalid={missing}
                        onChange={(e) =>
                          setDraftCosts((prev) => ({ ...prev, [p.id]: e.target.value }))
                        }
                        onBlur={(e) => void commitCost(p.id, e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
                        className="w-28 py-1.5"
                        aria-label={`Cost for ${p.name}`}
                      />
                    </td>
                    <td className="hidden px-5 py-3 tabular-nums text-charcoal/70 sm:table-cell">{sold}</td>
                    <td className="hidden px-5 py-3 tabular-nums text-charcoal/70 sm:table-cell">{unitMargin}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  sub,
  icon: Icon,
}: {
  label: string;
  value: string;
  sub: string;
  icon: typeof Wallet;
}) {
  return (
    <div className="rounded-2xl border border-charcoal/10 bg-white/60 p-5">
      <Icon className="h-5 w-5 text-forest" aria-hidden />
      <p className="mt-3 font-serif text-2xl font-light text-forest-deep">{value}</p>
      <p className="mt-0.5 text-xs text-charcoal/55">{label}</p>
      <p className="mt-1 text-[0.7rem] text-charcoal/40">{sub}</p>
    </div>
  );
}
