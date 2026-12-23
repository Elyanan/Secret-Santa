"use client";

import { useMemo, useState } from "react";
import { Download, Search, ShoppingCart } from "lucide-react";
import type { FulfillmentStatus, Grade, Order, PaymentStatus } from "@/lib/types";
import { FULFILLMENT_STATUSES, GRADES } from "@/lib/types";
import { allowedStatuses } from "@/lib/fulfillment";
import { ordersToCsv } from "@/lib/csv";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useAdminStore } from "@/components/admin/admin-store";
import { AdminPageHeader, DemoNote } from "@/components/admin/page-header";
import { OrderDetailDialog } from "@/components/admin/order-detail-dialog";
import {
  FulfillmentBadge,
  PaymentStatusBadge,
} from "@/components/admin/status-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Select } from "@/components/ui/field";
import { formatETB } from "@/lib/money";
import { formatDate } from "@/lib/utils";

export default function AdminOrdersPage() {
  const { orders, setFulfillment } = useAdminStore();
  const [query, setQuery] = useState("");
  const [payment, setPayment] = useState<"all" | PaymentStatus>("all");
  const [fulfillment, setFulfillmentFilter] = useState<"all" | FulfillmentStatus>(
    "all",
  );
  const [grade, setGrade] = useState<"all" | Grade>("all");
  const [selected, setSelected] = useState<Order | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [savingStatus, setSavingStatus] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...orders]
      .sort(
        (a, b) =>
          new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime(),
      )
      .filter((o) => {
        const matchesQuery =
          q === "" ||
          o.reference.toLowerCase().includes(q) ||
          o.purchaser.fullName.toLowerCase().includes(q) ||
          (o.purchaser.section ?? "").toLowerCase().includes(q) ||
          o.purchaser.phone.replace(/\s/g, "").includes(q.replace(/\s/g, ""));
        const matchesGrade = grade === "all" || o.purchaser.grade === grade;
        const matchesPayment = payment === "all" || o.paymentStatus === payment;
        const matchesFulfillment =
          fulfillment === "all" || o.fulfillmentStatus === fulfillment;
        return matchesQuery && matchesGrade && matchesPayment && matchesFulfillment;
      });
  }, [orders, query, grade, payment, fulfillment]);

  const exportCsv = () => {
    const csv = ordersToCsv(filtered);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    // Local calendar date (not UTC) so the file name matches the admin's day.
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    a.download = `secret-santa-orders-${stamp}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    // Revoke after the browser has started the download.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setExportOpen(false);
  };

  // Keep the selected order in sync with store updates.
  const current = selected
    ? orders.find((o) => o.id === selected.id) ?? null
    : null;

  return (
    <div>
      <AdminPageHeader
        title="Orders"
        description={`${orders.length} orders total`}
        action={
          <Button variant="outline" onClick={() => setExportOpen(true)} disabled={filtered.length === 0}>
            <Download className="h-4 w-4" aria-hidden /> Export CSV
          </Button>
        }
      />
      <DemoNote />

      {/* Filters */}
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_auto_auto_auto]">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal/75"
            aria-hidden
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search reference, name, section or phone…"
            aria-label="Search orders"
            className="w-full rounded-full border border-charcoal/15 bg-white/70 py-2.5 pl-10 pr-4 text-sm focus:border-forest focus:outline-none focus:ring-2 focus:ring-champagne/40"
          />
        </div>
        <Select
          value={grade}
          onChange={(e) => setGrade(e.target.value as typeof grade)}
          aria-label="Filter by grade"
          className="rounded-full lg:w-36"
        >
          <option value="all">All grades</option>
          {GRADES.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </Select>
        <Select
          value={payment}
          onChange={(e) => setPayment(e.target.value as typeof payment)}
          aria-label="Filter by payment status"
          className="rounded-full lg:w-40"
        >
          <option value="all">All payments</option>
          <option value="Pending">Pending</option>
          <option value="Confirmed">Confirmed</option>
          <option value="Rejected">Rejected</option>
        </Select>
        <Select
          value={fulfillment}
          onChange={(e) =>
            setFulfillmentFilter(e.target.value as typeof fulfillment)
          }
          aria-label="Filter by fulfillment status"
          className="rounded-full lg:w-56"
        >
          <option value="all">All fulfillment</option>
          {FULFILLMENT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={ShoppingCart}
          title="No orders match"
          description="Adjust your search or filters to see orders."
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-charcoal/10 bg-white/60">
          <table className="hidden w-full text-sm lg:table">
            <thead>
              <tr className="border-b hairline text-left text-xs uppercase tracking-wideish text-charcoal/75">
                <th className="px-4 py-3 font-medium">Reference</th>
                <th className="px-4 py-3 font-medium">Purchaser</th>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Total</th>
                <th className="px-4 py-3 font-medium">Payment</th>
                <th className="px-4 py-3 font-medium">Fulfillment</th>
              </tr>
            </thead>
            <tbody className="divide-y hairline">
              {filtered.map((o) => (
                <tr
                  key={o.id}
                  onClick={() => setSelected(o)}
                  className="cursor-pointer transition-colors hover:bg-forest/5"
                >
                  <td className="px-4 py-3 font-medium text-forest-deep">
                    {o.reference}
                    {o.isDemo && (
                      <span className="ml-1.5 rounded bg-champagne/20 px-1.5 py-0.5 text-[0.6rem] font-medium uppercase text-champagne-dark">
                        Demo
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-charcoal">{o.purchaser.fullName}</p>
                    <p className="text-xs text-charcoal/75">
                      {o.purchaser.grade}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-charcoal/75">
                    {formatDate(o.submittedAt)}
                  </td>
                  <td className="px-4 py-3 font-medium tabular-nums text-charcoal">
                    {formatETB(o.total)}
                  </td>
                  <td className="px-4 py-3">
                    <PaymentStatusBadge status={o.paymentStatus} />
                  </td>
                  <td className="px-4 py-3">
                    <FulfillmentBadge status={o.fulfillmentStatus} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Mobile / tablet list */}
          <ul className="divide-y hairline lg:hidden">
            {filtered.map((o) => (
              <li key={o.id}>
                <button
                  onClick={() => setSelected(o)}
                  className="flex w-full flex-col gap-2 p-4 text-left transition-colors hover:bg-forest/5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-forest-deep">
                      {o.reference}
                    </span>
                    <span className="font-medium tabular-nums text-charcoal">
                      {formatETB(o.total)}
                    </span>
                  </div>
                  <div className="text-xs text-charcoal/75">
                    {o.purchaser.fullName} · {o.purchaser.grade} ·{" "}
                    {formatDate(o.submittedAt)}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <PaymentStatusBadge status={o.paymentStatus} />
                    <FulfillmentBadge status={o.fulfillmentStatus} />
                    {o.customization.giftWrap && <Badge tone="cranberry">Gift wrap</Badge>}
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <OrderDetailDialog
        order={current}
        open={!!current}
        onClose={() => setSelected(null)}
        footer={
          current && allowedStatuses(current).length > 1 ? (
            <div>
              <p className="eyebrow mb-2">Update fulfillment</p>
              <Select
                value={current.fulfillmentStatus}
                disabled={savingStatus}
                onChange={async (e) => {
                  setSavingStatus(true);
                  await setFulfillment(current.id, e.target.value as FulfillmentStatus);
                  setSavingStatus(false);
                }}
                aria-label="Update fulfillment status"
              >
                {allowedStatuses(current).map((s) => (
                  <option key={s} value={s}>
                    {s === current.fulfillmentStatus ? `${s} (current)` : `Move to: ${s}`}
                  </option>
                ))}
              </Select>
              {current.paymentStatus !== "Confirmed" && (
                <p className="mt-2 text-xs text-charcoal/75">
                  Preparation and delivery unlock once the payment is approved.
                </p>
              )}
            </div>
          ) : null
        }
      />

      <ConfirmDialog
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        onConfirm={exportCsv}
        title="Export orders to CSV?"
        description={`This downloads ${filtered.length} order${filtered.length === 1 ? "" : "s"} (matching your current filters) including student names, grades and phone numbers. Store the file securely and delete it when no longer needed.`}
        confirmLabel="Download CSV"
      />
    </div>
  );
}
