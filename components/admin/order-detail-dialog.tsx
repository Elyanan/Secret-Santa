"use client";

import { useEffect, useState } from "react";
import { Download, ExternalLink, FileText, Gift, History, ImageIcon, Loader2, Phone } from "lucide-react";
import type { Order, OrderStatusEvent } from "@/lib/types";
import { fetchOrderHistory, getReceiptUrl } from "@/lib/data/admin-api";
import { formatFileSize } from "@/lib/validation";
import { Dialog } from "@/components/ui/dialog";
import { FulfillmentBadge, PaymentStatusBadge } from "./status-badge";
import { formatETB } from "@/lib/money";
import { formatDateTime } from "@/lib/utils";

export function OrderDetailDialog({
  order,
  open,
  onClose,
  footer,
}: {
  order: Order | null;
  open: boolean;
  onClose: () => void;
  footer?: React.ReactNode;
}) {
  if (!order) return null;
  return <OrderDetailBody order={order} open={open} onClose={onClose} footer={footer} />;
}

function OrderDetailBody({
  order,
  open,
  onClose,
  footer,
}: {
  order: Order;
  open: boolean;
  onClose: () => void;
  footer?: React.ReactNode;
}) {
  const receiptPath = order.payment.receiptPath;
  const isPdf =
    receiptPath?.toLowerCase().endsWith(".pdf") ||
    order.payment.receiptFileName?.toLowerCase().endsWith(".pdf");

  // Short-lived signed URL (5 min) — the receipts bucket is private.
  const [receiptUrl, setReceiptUrl] = useState<string | null>(null);
  const [receiptState, setReceiptState] = useState<"idle" | "loading" | "error">("idle");
  const [history, setHistory] = useState<OrderStatusEvent[] | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setReceiptUrl(null);
    setHistory(null);
    if (receiptPath) {
      setReceiptState("loading");
      getReceiptUrl(receiptPath)
        .then((u) => !cancelled && (setReceiptUrl(u), setReceiptState("idle")))
        .catch(() => !cancelled && setReceiptState("error"));
    }
    fetchOrderHistory(order.id)
      .then((h) => !cancelled && setHistory(h))
      .catch(() => !cancelled && setHistory([]));
    return () => {
      cancelled = true;
    };
    // Refetch history whenever statuses change.
  }, [open, order.id, receiptPath, order.paymentStatus, order.fulfillmentStatus]);

  const openReceipt = async (download: boolean) => {
    if (!receiptPath) return;
    try {
      const url = await getReceiptUrl(receiptPath, download);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch {
      setReceiptState("error");
    }
  };

  return (
    <Dialog open={open} onClose={onClose} label={`Order ${order.reference}`} size="lg">
      <div className="p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3 pr-12">
          <div>
            <p className="eyebrow mb-1">Order</p>
            <h2 className="font-serif text-2xl font-light text-forest-deep">
              {order.reference}
            </h2>
            <p className="mt-1 text-xs text-charcoal/75">
              Submitted {formatDateTime(order.submittedAt)}
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <PaymentStatusBadge status={order.paymentStatus} />
            <FulfillmentBadge status={order.fulfillmentStatus} />
          </div>
        </div>

        {order.rejectionReason && (
          <p className="mt-4 rounded-lg bg-cranberry/8 p-3 text-sm text-cranberry">
            <strong className="font-medium">Payment rejected:</strong>{" "}
            {order.rejectionReason}
          </p>
        )}

        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <Section title="Purchaser">
            <p className="font-medium text-charcoal">
              {order.purchaser.fullName}
            </p>
            <p className="text-charcoal/75">
              {order.purchaser.grade}
              {order.purchaser.section ? ` · Section ${order.purchaser.section}` : ""}
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-charcoal/75">
              <Phone className="h-3.5 w-3.5" aria-hidden />
              {order.purchaser.phone}
            </p>
          </Section>

          {/* Older orders only — checkout no longer collects a recipient. */}
          {order.recipient && (
            <Section title="Recipient">
              <p className="font-medium text-charcoal">{order.recipient.fullName}</p>
              <p className="text-charcoal/75">{order.recipient.grade}</p>
              {order.recipient.section && (
                <p className="text-charcoal/75">{order.recipient.section}</p>
              )}
            </Section>
          )}
        </div>

        {/* Items */}
        <Section title="Items" className="mt-6">
          <ul className="divide-y hairline">
            {order.items.map((item, idx) => (
              <li key={`${item.productId}-${idx}`} className="flex justify-between gap-4 py-2">
                <div>
                  <p className="text-charcoal">
                    {item.name}{" "}
                    <span className="text-charcoal/75">× {item.quantity}</span>
                  </p>
                  {item.recipient && (
                    <p className="text-xs text-charcoal/75">
                      For {item.recipient.fullName} · {item.recipient.grade}
                      {item.recipient.section ? ` · ${item.recipient.section}` : ""}
                    </p>
                  )}
                </div>
                <span className="shrink-0 tabular-nums text-charcoal">
                  {formatETB(item.unitPrice * item.quantity)}
                </span>
              </li>
            ))}
          </ul>
          {order.customization.giftWrap ? (
            <div className="mt-2 flex items-center justify-between gap-4 rounded-xl border border-cranberry/30 bg-cranberry/5 px-3 py-2.5 text-cranberry">
              <span className="flex items-center gap-2 font-semibold">
                <Gift className="h-4 w-4" aria-hidden /> Wrap this gift
              </span>
              <span className="tabular-nums">{order.wrapFee > 0 ? formatETB(order.wrapFee) : "Free"}</span>
            </div>
          ) : (
            <p className="mt-2 text-sm text-charcoal/75">No gift wrapping</p>
          )}
          <div className="mt-3 flex items-center justify-between border-t hairline pt-3">
            <span className="text-sm text-charcoal/75">Total</span>
            <span className="text-lg font-bold tabular-nums text-forest-deep">{formatETB(order.total)}</span>
          </div>
        </Section>

        {order.customization.message && (
          <Section title="Gift message" className="mt-6">
            <p className="rounded-lg bg-forest/5 p-3 italic text-charcoal/75">
              “{order.customization.message}”
            </p>
            <p className="mt-1.5 text-xs text-charcoal/75">
              {order.customization.revealPurchaser
                ? `Signed from ${order.purchaser.fullName}`
                : "Sent anonymously"}
            </p>
          </Section>
        )}

        {/* Payment + receipt */}
        <Section title="Payment" className="mt-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1 text-charcoal/70">
              <p>
                Method:{" "}
                <span className="font-medium text-charcoal">
                  {order.payment.method}
                </span>
              </p>
              {order.payment.transactionReference && (
                <p>
                  Transaction ref:{" "}
                  <span className="font-mono text-charcoal">
                    {order.payment.transactionReference}
                  </span>
                </p>
              )}
              <p>
                Expected amount:{" "}
                <span className="font-medium text-charcoal">
                  {formatETB(order.total)}
                </span>
              </p>
            </div>

            {/* Receipt (private; signed URL) */}
            <div className="rounded-xl border border-charcoal/12 bg-ivory-warm p-3">
              <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-lg bg-white/70">
                {!receiptPath ? (
                  <span className="px-4 text-center text-xs text-charcoal/75">
                    No receipt file on record{order.isDemo ? " (demo order)" : ""}.
                  </span>
                ) : receiptState === "loading" ? (
                  <Loader2 className="h-6 w-6 animate-spin text-charcoal/75" aria-hidden />
                ) : receiptState === "error" ? (
                  <span className="px-4 text-center text-xs text-cranberry">
                    Couldn&rsquo;t load the receipt. Try opening it again.
                  </span>
                ) : isPdf || !receiptUrl ? (
                  <div className="flex flex-col items-center gap-1.5 text-charcoal/75">
                    {isPdf ? <FileText className="h-9 w-9" aria-hidden /> : <ImageIcon className="h-9 w-9" aria-hidden />}
                    <span className="text-[0.65rem] uppercase tracking-wideish">PDF receipt</span>
                  </div>
                ) : (
                  <img
                    src={receiptUrl}
                    alt={`Payment receipt for ${order.reference}`}
                    className="h-full w-full object-contain"
                    referrerPolicy="no-referrer"
                  />
                )}
              </div>
              <p className="mt-2 truncate text-xs text-charcoal/75">
                {order.payment.receiptFileName ?? "No file"}
                {order.payment.receiptFileSize ? ` · ${formatFileSize(order.payment.receiptFileSize)}` : ""}
              </p>
              {receiptPath && (
                <div className="mt-2 flex gap-3 text-xs font-medium text-forest">
                  <button onClick={() => void openReceipt(false)} className="inline-flex items-center gap-1 hover:underline">
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden /> Open
                  </button>
                  <button onClick={() => void openReceipt(true)} className="inline-flex items-center gap-1 hover:underline">
                    <Download className="h-3.5 w-3.5" aria-hidden /> Download
                  </button>
                </div>
              )}
            </div>
          </div>
        </Section>

        {/* Status history */}
        <Section title="History" className="mt-6">
          {history === null ? (
            <p className="flex items-center gap-2 text-xs text-charcoal/75">
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> Loading history…
            </p>
          ) : history.length === 0 ? (
            <p className="text-xs text-charcoal/75">No status changes recorded yet.</p>
          ) : (
            <ol className="space-y-2 border-l border-charcoal/12 pl-4">
              {history.map((h, i) => (
                <li key={i} className="relative text-xs text-charcoal/75">
                  <span className="absolute -left-[1.3rem] top-1 h-2 w-2 rounded-full bg-forest/40" aria-hidden />
                  <span className="font-medium text-charcoal">
                    {h.kind === "payment" ? "Payment" : "Status"}: {h.toStatus}
                  </span>
                  {h.fromStatus && <span className="text-charcoal/75"> (from {h.fromStatus})</span>}
                  <span className="block text-charcoal/75">
                    <History className="mr-1 inline h-3 w-3" aria-hidden />
                    {formatDateTime(h.changedAt)}
                    {h.note ? ` — ${h.note}` : ""}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </Section>

        {footer && <div className="mt-7">{footer}</div>}
      </div>
    </Dialog>
  );
}

function Section({
  title,
  children,
  className,
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <p className="eyebrow mb-2">{title}</p>
      <div className="text-sm">{children}</div>
    </div>
  );
}
