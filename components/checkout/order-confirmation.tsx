"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Clock, Copy, PackageCheck, Sparkles } from "lucide-react";
import type { Order } from "@/lib/types";
import { getLastOrder } from "@/lib/placed-order";
import { ButtonLink } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { OrderSummary } from "./order-summary";
import { formatETB } from "@/lib/money";

export function OrderConfirmation({ reference }: { reference: string }) {
  const [order, setOrder] = useState<Order | null>(null);
  const [ready, setReady] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const stored = getLastOrder();
    if (stored && stored.reference === reference) {
      setOrder(stored);
    }
    setReady(true);
  }, [reference]);

  const copyRef = async () => {
    try {
      await navigator.clipboard.writeText(reference);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="site-container max-w-2xl py-14 sm:py-20">
      <div className="text-center">
        <span className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-forest/10 text-forest">
          <CheckCircle2 className="h-8 w-8" aria-hidden />
        </span>
        <p className="eyebrow mb-3">Order received</p>
        <h1 className="font-serif text-3xl font-light text-forest-deep sm:text-4xl">
          Thank you — your order is in!
        </h1>
        <p className="mx-auto mt-4 max-w-md text-charcoal/65">
          We&apos;ve received your order and payment details. Your gift will be
          prepared and hand-delivered once the club verifies your payment.
        </p>
      </div>

      {/* Reference */}
      <div className="mt-8 flex flex-col items-center gap-3 rounded-2xl border border-charcoal/10 bg-white/60 p-6 text-center">
        <span className="text-xs uppercase tracking-widest2 text-charcoal/45">
          Order reference
        </span>
        <div className="flex items-center gap-3">
          <span className="font-serif text-2xl font-medium tracking-wide text-forest-deep">
            {reference}
          </span>
          <button
            onClick={copyRef}
            aria-label="Copy order reference"
            className="inline-flex items-center gap-1 rounded-full border border-forest/25 px-2.5 py-1 text-xs font-medium text-forest transition-colors hover:bg-forest hover:text-ivory"
          >
            <Copy className="h-3 w-3" aria-hidden />
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
        <Badge tone="warning" className="mt-1">
          <Clock className="h-3.5 w-3.5" aria-hidden />
          Pending payment verification
        </Badge>
        <p className="mt-1 text-xs text-charcoal/50">
          Keep this reference — you may be asked for it when your gift is
          delivered.
        </p>
      </div>

      {/* What happens next */}
      <div className="mt-6 rounded-2xl border border-charcoal/10 bg-white/50 p-6">
        <h2 className="mb-4 font-serif text-lg font-light text-forest-deep">
          What happens next
        </h2>
        <ol className="space-y-4">
          <Step
            icon={Clock}
            title="Payment verification"
            body="A club administrator checks your uploaded receipt against the payment received."
          />
          <Step
            icon={PackageCheck}
            title="Gift preparation"
            body="Once your payment is confirmed, your gift is wrapped and prepared for delivery."
          />
          <Step
            icon={Sparkles}
            title="Hand delivery"
            body="Your gift is handed over within the school — no shipping required. The club will contact you if anything is needed."
          />
        </ol>
      </div>

      {order && (
        <div className="mt-6 rounded-2xl border border-charcoal/10 bg-white/50 p-6">
          <h2 className="mb-4 font-serif text-lg font-light text-forest-deep">
            Order details
          </h2>
          <OrderSummary
            items={order.items.map((i) => ({
              product: {
                id: i.productId,
                name: i.name,
                price: i.unitPrice,
                description: "",
                category: "Accessories",
                available: true,
                published: true,
                createdAt: "",
              },
              quantity: i.quantity,
            }))}
            subtotal={order.total - order.wrapFee}
            wrapFee={order.wrapFee}
            total={order.total}
            compact
          />
          <dl className="mt-5 space-y-2 border-t hairline pt-4 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-charcoal/55">Ordered by</dt>
              <dd className="text-right text-charcoal">
                {order.purchaser.fullName} · {order.purchaser.grade}
                {order.purchaser.section ? ` · Section ${order.purchaser.section}` : ""}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-charcoal/55">Payment method</dt>
              <dd className="text-charcoal">{order.payment.method}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-charcoal/55">Amount paid</dt>
              <dd className="font-medium text-forest-deep">
                {formatETB(order.total)}
              </dd>
            </div>
          </dl>
        </div>
      )}

      {ready && !order && (
        <p className="mt-6 rounded-xl bg-forest/5 p-4 text-center text-sm text-charcoal/60">
          Your order was submitted. The full details are shown on the device
          where you placed the order.
        </p>
      )}

      <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
        <ButtonLink href="/#gifts" size="lg">
          Return to shopping
        </ButtonLink>
        <ButtonLink href="/" variant="outline" size="lg">
          Back to home
        </ButtonLink>
      </div>

      <p className="mt-8 text-center text-xs text-charcoal/40">
        Your order is confirmed only after the club verifies your payment. If
        anything doesn&apos;t match, the club will contact you on the phone number
        you provided.
      </p>
    </div>
  );
}

function Step({
  icon: Icon,
  title,
  body,
}: {
  icon: typeof Clock;
  title: string;
  body: string;
}) {
  return (
    <li className="flex gap-4">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-champagne/20 text-champagne-dark">
        <Icon className="h-4 w-4" aria-hidden />
      </span>
      <div>
        <p className="text-sm font-medium text-charcoal">{title}</p>
        <p className="mt-0.5 text-sm text-charcoal/60">{body}</p>
      </div>
    </li>
  );
}
