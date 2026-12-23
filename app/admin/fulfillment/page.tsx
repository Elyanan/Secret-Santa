"use client";

import { useState } from "react";
import { Truck } from "lucide-react";
import type { FulfillmentStatus, Order } from "@/lib/types";
import { allowedStatuses } from "@/lib/fulfillment";
import { useAdminStore } from "@/components/admin/admin-store";
import { AdminPageHeader, DemoNote } from "@/components/admin/page-header";
import { OrderDetailDialog } from "@/components/admin/order-detail-dialog";
import { FulfillmentBadge } from "@/components/admin/status-badge";
import { Select } from "@/components/ui/field";
import { EmptyState } from "@/components/ui/empty-state";
import { formatETB } from "@/lib/money";

// The active pipeline (Cancelled / Rejected shown only if present).
const PIPELINE: FulfillmentStatus[] = [
  "Pending Payment Verification",
  "Payment Confirmed",
  "Preparing Gift",
  "Ready for Delivery",
  "Delivered",
];

export default function AdminFulfillmentPage() {
  const { orders, setFulfillment } = useAdminStore();
  const [viewing, setViewing] = useState<Order | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  const change = async (o: Order, next: FulfillmentStatus) => {
    setSavingId(o.id);
    await setFulfillment(o.id, next);
    setSavingId(null);
  };

  const extraStatuses = (["Payment Rejected", "Cancelled"] as FulfillmentStatus[]).filter(
    (s) => orders.some((o) => o.fulfillmentStatus === s),
  );
  const columns = [...PIPELINE, ...extraStatuses];

  const current = viewing
    ? orders.find((o) => o.id === viewing.id) ?? null
    : null;

  return (
    <div>
      <AdminPageHeader
        title="Order fulfillment"
        description="Track and update each order's progress toward delivery."
      />
      <DemoNote />
      <p className="mb-6 text-sm text-charcoal/75">
        Only valid next steps are offered. Gifts can be prepared, marked ready or delivered only
        after the payment is confirmed. Payment stages change automatically when you approve or
        reject a payment.
      </p>

      <div className="space-y-6">
        {columns.map((status) => {
          const group = orders.filter((o) => o.fulfillmentStatus === status);
          return (
            <section key={status}>
              <div className="mb-3 flex items-center gap-2">
                <FulfillmentBadge status={status} />
                <span className="text-sm text-charcoal/75">
                  {group.length} {group.length === 1 ? "order" : "orders"}
                </span>
              </div>

              {group.length === 0 ? (
                <p className="rounded-xl border border-dashed border-charcoal/15 px-4 py-3 text-sm text-charcoal/75">
                  No orders at this stage.
                </p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {group.map((o) => (
                    <div
                      key={o.id}
                      className="flex flex-col rounded-2xl border border-charcoal/10 bg-white/60 p-4"
                    >
                      <button
                        onClick={() => setViewing(o)}
                        className="text-left"
                      >
                        <p className="font-medium text-forest-deep hover:underline">
                          {o.reference}
                        </p>
                        <p className="mt-0.5 text-xs text-charcoal/75">
                          {o.purchaser.fullName} · {o.purchaser.grade}
                          {o.purchaser.section ? ` · Section ${o.purchaser.section}` : ""}
                        </p>
                        <p className="mt-0.5 text-xs text-charcoal/75">
                          {o.items.length} item
                          {o.items.length > 1 ? "s" : ""} · {formatETB(o.total)}
                          {o.customization.giftWrap && (
                            <strong className="ml-1 text-cranberry">· Gift wrap</strong>
                          )}
                        </p>
                      </button>
                      <div className="mt-3">
                        <label className="sr-only" htmlFor={`fs-${o.id}`}>
                          Update status for {o.reference}
                        </label>
                        {allowedStatuses(o).length > 1 ? (
                          <Select
                            id={`fs-${o.id}`}
                            value={o.fulfillmentStatus}
                            disabled={savingId === o.id}
                            onChange={(e) => void change(o, e.target.value as FulfillmentStatus)}
                            className="py-2 text-xs"
                          >
                            {allowedStatuses(o).map((s) => (
                              <option key={s} value={s}>
                                {s === o.fulfillmentStatus ? `${s} (current)` : `Move to: ${s}`}
                              </option>
                            ))}
                          </Select>
                        ) : (
                          <p className="text-xs text-charcoal/75">No further changes possible.</p>
                        )}
                        {savingId === o.id && (
                          <p className="mt-1 text-[0.7rem] text-charcoal/75" role="status">Saving…</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          );
        })}

        {orders.length === 0 && (
          <EmptyState icon={Truck} title="No orders to fulfill yet" />
        )}
      </div>

      <OrderDetailDialog
        order={current}
        open={!!current}
        onClose={() => setViewing(null)}
      />
    </div>
  );
}
