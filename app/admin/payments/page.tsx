"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Check, FileText, ImageIcon, Receipt, X } from "lucide-react";
import type { Order } from "@/lib/types";
import { useAdminStore } from "@/components/admin/admin-store";
import { AdminPageHeader, DemoNote } from "@/components/admin/page-header";
import { canReviewPayment } from "@/lib/fulfillment";
import { OrderDetailDialog } from "@/components/admin/order-detail-dialog";
import { PaymentStatusBadge } from "@/components/admin/status-badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Textarea } from "@/components/ui/field";
import { formatETB } from "@/lib/money";
import { formatDate } from "@/lib/utils";

export default function AdminPaymentsPage() {
  const { orders, approvePayment, rejectPayment } = useAdminStore();
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [approving, setApproving] = useState<Order | null>(null);
  const [rejecting, setRejecting] = useState<Order | null>(null);
  const [reason, setReason] = useState("");
  const [working, setWorking] = useState(false);

  const viewing = orders.find((o) => o.id === viewingId) ?? null;
  const setViewing = (o: Order | null) => setViewingId(o?.id ?? null);

  const pending = orders.filter(
    (o) => o.paymentStatus === "Pending" && o.fulfillmentStatus !== "Cancelled",
  );
  const reviewed = orders.filter((o) => o.paymentStatus !== "Pending");

  /**
   * Other orders that use the same transaction reference with the same
   * method — a strong signal of a reused receipt. Only older orders carry a
   * reference (checkout no longer asks for one).
   */
  const duplicates = useMemo(() => {
    const keyOf = (o: Order) => {
      const ref = o.payment.transactionReference?.trim().toLowerCase();
      return ref ? `${o.payment.method}:${ref}` : null;
    };
    const map = new Map<string, Order[]>();
    for (const o of orders) {
      const key = keyOf(o);
      if (!key || o.fulfillmentStatus === "Cancelled") continue;
      map.set(key, [...(map.get(key) ?? []), o]);
    }
    return (o: Order) => {
      const key = keyOf(o);
      return key ? (map.get(key) ?? []).filter((x) => x.id !== o.id) : [];
    };
  }, [orders]);

  const doApprove = async () => {
    if (!approving) return;
    setWorking(true);
    await approvePayment(approving.id);
    setWorking(false);
    setApproving(null);
  };

  const doReject = async () => {
    if (!rejecting) return;
    setWorking(true);
    await rejectPayment(rejecting.id, reason);
    setWorking(false);
    setRejecting(null);
  };

  return (
    <div>
      <AdminPageHeader
        title="Payment verification"
        description={`${pending.length} ${pending.length === 1 ? "receipt" : "receipts"} awaiting review`}
      />
      <DemoNote />
      <p className="mb-6 text-sm text-charcoal/60">
        Before approving, open the receipt and confirm the matching transfer has actually arrived
        in the Telebirr or CBE account with the expected amount. A receipt image alone is not
        proof of payment.
      </p>

      {pending.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title="All caught up"
          description="There are no payments awaiting verification right now."
        />
      ) : (
        <div className="space-y-4">
          {pending.map((o) => {
            const isPdf = (o.payment.receiptPath ?? o.payment.receiptFileName ?? "")
              .toLowerCase()
              .endsWith(".pdf");
            const dupes = duplicates(o);
            return (
              <div
                key={o.id}
                className="rounded-2xl border border-charcoal/10 bg-white/60 p-5"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                  {/* Receipt thumb */}
                  <button
                    onClick={() => setViewing(o)}
                    className="flex h-24 w-full shrink-0 items-center justify-center rounded-xl bg-ivory-warm text-charcoal/40 transition-colors hover:text-forest sm:w-32"
                    aria-label={`View receipt for ${o.reference}`}
                  >
                    {isPdf ? (
                      <FileText className="h-8 w-8" aria-hidden />
                    ) : (
                      <ImageIcon className="h-8 w-8" aria-hidden />
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="font-serif text-lg font-medium text-forest-deep">
                        {o.reference}
                      </span>
                      <PaymentStatusBadge status={o.paymentStatus} />
                    </div>
                    <dl className="mt-2 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
                      <Row
                        label="Purchaser"
                        value={`${o.purchaser.fullName} · ${o.purchaser.grade}${o.purchaser.section ? ` · Section ${o.purchaser.section}` : ""}`}
                      />
                      <Row label="Method" value={o.payment.method} />
                      <Row
                        label="Expected amount"
                        value={formatETB(o.total)}
                        strong
                      />
                      {o.payment.transactionReference && (
                        <Row
                          label="Transaction ref"
                          value={o.payment.transactionReference}
                          mono
                        />
                      )}
                      <Row label="Submitted" value={formatDate(o.submittedAt)} />
                      <Row
                        label="Receipt"
                        value={o.payment.receiptFileName ?? "—"}
                      />
                    </dl>

                    {dupes.length > 0 && (
                      <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-300/70 bg-amber-50 p-3 text-xs text-amber-900" role="alert">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                        <p>
                          <strong className="font-semibold">Possible duplicate:</strong> this
                          transaction reference is also used by{" "}
                          {dupes.map((d) => `${d.reference} (${d.paymentStatus})`).join(", ")}.
                          {dupes.some((d) => d.paymentStatus === "Confirmed") &&
                            " Approval will be blocked because another order with this reference is already confirmed."}
                        </p>
                      </div>
                    )}

                    <div className="mt-4 flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        onClick={() => setApproving(o)}
                      >
                        <Check className="h-4 w-4" aria-hidden /> Approve payment
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setReason("");
                          setRejecting(o);
                        }}
                      >
                        <X className="h-4 w-4" aria-hidden /> Reject
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setViewing(o)}
                      >
                        View details
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Recently reviewed */}
      {reviewed.length > 0 && (
        <div className="mt-10">
          <h2 className="mb-3 font-serif text-xl font-light text-forest-deep">
            Recently reviewed
          </h2>
          <ul className="divide-y hairline overflow-hidden rounded-2xl border border-charcoal/10 bg-white/60">
            {reviewed.map((o) => (
              <li
                key={o.id}
                className="flex flex-wrap items-center gap-3 px-4 py-3"
              >
                <button
                  onClick={() => setViewing(o)}
                  className="font-medium text-forest-deep hover:underline"
                >
                  {o.reference}
                </button>
                <span className="text-sm text-charcoal/55">
                  {o.purchaser.fullName}
                </span>
                <PaymentStatusBadge status={o.paymentStatus} />
                <span className="ml-auto text-sm font-medium tabular-nums text-charcoal">
                  {formatETB(o.total)}
                </span>
                {o.paymentStatus === "Rejected" && canReviewPayment(o) && (
                  <Button size="sm" variant="ghost" onClick={() => setApproving(o)}>
                    Approve instead
                  </Button>
                )}
                {o.paymentStatus === "Confirmed" && o.fulfillmentStatus === "Payment Confirmed" && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setReason("");
                      setRejecting(o);
                    }}
                  >
                    Reverse
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      <OrderDetailDialog
        order={viewing}
        open={!!viewing}
        onClose={() => setViewing(null)}
      />

      <ConfirmDialog
        open={!!approving}
        onClose={() => !working && setApproving(null)}
        onConfirm={() => void doApprove()}
        loading={working}
        title="Approve this payment?"
        description={`Only approve after confirming ${formatETB(approving?.total ?? 0)} for ${approving?.reference} has arrived in the ${approving?.payment.method} account, matching the uploaded receipt. The order will move to “Payment Confirmed”.`}
        confirmLabel="Approve payment"
      />

      <ConfirmDialog
        open={!!rejecting}
        onClose={() => !working && setRejecting(null)}
        onConfirm={() => void doReject()}
        loading={working}
        title="Reject this payment?"
        description={`Mark payment for ${rejecting?.reference} as rejected. Add a reason so the decision is recorded clearly.`}
        confirmLabel="Reject payment"
        danger
      >
        <Textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Reason (e.g. amount did not match, payment not found in account)…"
          aria-label="Rejection reason"
          maxLength={500}
        />
      </ConfirmDialog>
    </div>
  );
}

function Row({
  label,
  value,
  strong = false,
  mono = false,
}: {
  label: string;
  value: string;
  strong?: boolean;
  mono?: boolean;
}) {
  return (
    <div className="flex gap-2">
      <dt className="text-charcoal/50">{label}:</dt>
      <dd
        className={`${strong ? "font-medium text-forest-deep" : "text-charcoal"} ${mono ? "font-mono" : ""}`}
      >
        {value}
      </dd>
    </div>
  );
}
