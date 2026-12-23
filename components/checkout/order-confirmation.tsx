"use client";

import { useEffect, useState } from "react";
import { Clock, Gift, HandHeart, PackageCheck, ReceiptText, SearchX } from "lucide-react";
import type { Order } from "@/lib/types";
import { getLastOrder } from "@/lib/placed-order";
import { ButtonLink } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { HangingBauble, Snowbank, Snowfall, StarLoader, StringLights } from "@/components/festive/decor";
import { Ambient } from "@/components/festive/motion";
import { OrderSummary } from "./order-summary";
import { formatETB } from "@/lib/money";

/**
 * Celebrates only an order the server has confirmed creating (saved in this
 * tab by checkout). Any other address gets a neutral message, never success.
 */
export function OrderConfirmation({ reference }: { reference: string }) {
  const [order, setOrder] = useState<Order | null | undefined>(undefined);

  useEffect(() => {
    const stored = getLastOrder();
    setOrder(stored && stored.reference === reference ? stored : null);
  }, [reference]);

  if (order === undefined) {
    return (
      <div role="status" className="flex min-h-[60vh] items-center justify-center">
        <StarLoader className="h-12 w-12 text-champagne" />
        <span className="sr-only">Loading your order</span>
      </div>
    );
  }

  if (order === null) {
    return (
      <div className="site-container max-w-xl py-20 text-center">
        <SearchX className="mx-auto h-14 w-14 text-forest" strokeWidth={1.4} aria-hidden />
        <h1 className="serif-display mt-5 text-4xl text-forest-deep">We can’t show that order here</h1>
        <p className="mt-4 text-lg text-charcoal/80">
          For privacy, order details appear only in the browser tab where the order was placed. If you
          kept your reference, the club can look it up for you.
        </p>
        <ButtonLink href="/#gifts" variant="festive" size="lg" className="mt-8">
          Back to the gifts
        </ButtonLink>
      </div>
    );
  }

  const wrapped = order.customization.giftWrap;

  return (
    <>
      <Ambient className="night on-dark relative overflow-hidden text-ivory">
        <Snowfall count={18} />
        <StringLights />
        <HangingBauble color="red" thread={90} size={44} className="left-[5%] hidden md:block" />
        <HangingBauble color="gold" thread={130} size={48} delay={-1.5} className="right-[6%] hidden md:block" />
        <div className="site-container relative pb-28 pt-20 text-center sm:pb-36 sm:pt-24">
          <OpeningGift />
          <h1 className="serif-display mx-auto mt-6 max-w-3xl text-4xl leading-[1.08] text-white sm:text-6xl">
            Ho Ho Ho! Your order has been placed!
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-balance text-lg leading-relaxed text-ivory/90">
            Thank you for being part of Yeneta Academy’s Secret Santa celebration. Your kindness
            helps make this Christmas a little more magical.
          </p>
        </div>
        <Snowbank />
      </Ambient>

      <div className="site-container relative -mt-10 max-w-5xl sm:-mt-14">
        <section aria-label="Order reference" className="card overflow-hidden">
          <div aria-hidden className="candy-stripe h-2" />
          <div className="flex flex-col items-center justify-between gap-5 p-5 text-center sm:flex-row sm:p-7 sm:text-left">
            <div>
              <p className="text-charcoal/75">Your order reference</p>
              <p className="select-all text-3xl font-bold tracking-wide text-forest-deep" data-testid="order-reference">
                {order.reference}
              </p>
              <p className="mt-1 text-sm text-charcoal/75">Keep it. You may be asked for it.</p>
            </div>
            <div className="flex flex-col items-center gap-3 sm:items-end">
              <CopyButton value={order.reference} label="order reference" />
              <p className="flex items-center gap-2 rounded-full bg-champagne/25 px-4 py-2 font-semibold text-champagne-dark">
                <Clock className="h-4 w-4" aria-hidden /> Payment waiting to be verified
              </p>
            </div>
          </div>
        </section>

        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <section aria-labelledby="details-title" className="card p-5 sm:p-7">
            <h2 id="details-title" className="font-serif text-2xl text-forest-deep">
              Your order
            </h2>
            <OrderSummary
              items={order.items.map((i) => ({
                product: {
                  id: i.productId,
                  name: i.name,
                  slug: i.slug,
                  image: i.image,
                  price: i.unitPrice,
                  description: "",
                  category: "Gift Sets",
                  available: true,
                  published: true,
                  createdAt: "",
                },
                quantity: i.quantity,
              }))}
              subtotal={order.total - order.wrapFee}
              wrapFee={order.wrapFee}
              wrapped={wrapped}
              total={order.total}
            />
            <dl className="mt-5 space-y-2 border-t border-champagne/40 pt-4">
              <Row label="Gift wrapping" value={wrapped ? "Yes" : "No"} />
              <Row
                label="Ordered by"
                value={`${order.purchaser.fullName}, ${order.purchaser.grade}${order.purchaser.section ? `, section ${order.purchaser.section}` : ""}`}
              />
              <Row label="Payment method" value={order.payment.method} />
              <Row label="Amount to be verified" value={formatETB(order.total)} />
            </dl>
          </section>

          <section aria-labelledby="next-title" className="card p-5 sm:p-7">
            <h2 id="next-title" className="font-serif text-2xl text-forest-deep">
              What happens next
            </h2>
            <ol className="mt-5 space-y-5">
              <Step icon={ReceiptText} title="We check your payment">
                The club compares your receipt with the payment it received.
              </Step>
              <Step icon={wrapped ? Gift : PackageCheck} title={wrapped ? "We wrap your gift" : "We prepare your gift"}>
                This starts once your payment is verified.
              </Step>
              <Step icon={HandHeart} title="We deliver it by hand">
                Handed over at school, and your name stays secret.
              </Step>
            </ol>
            <p className="mt-5 border-t border-champagne/40 pt-4 text-sm text-charcoal/75">
              If anything doesn’t match, the club will call the phone number you gave.
            </p>
          </section>
        </div>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <ButtonLink href="/#gifts" size="lg" variant="festive">
            Return to the shop
          </ButtonLink>
          <ButtonLink href="/our-cause" size="lg" variant="outline">
            See who it helps
          </ButtonLink>
        </div>
      </div>
    </>
  );
}

const COLORS = ["#F4D895", "#E2404B", "#FFFFFF", "#4DB583"];
/** Confetti: fixed positions around the box, no physics library needed. */
const BURST = Array.from({ length: 22 }, (_, i) => {
  const angle = (-168 + (i * 156) / 21) * (Math.PI / 180);
  const reach = 110 + ((i * 47) % 90);
  return {
    x: `${Math.round(Math.cos(angle) * reach * 1.25)}px`,
    y: `${Math.round(Math.sin(angle) * reach)}px`,
    r: `${(i * 97) % 360}deg`,
    color: COLORS[i % COLORS.length],
    star: i % 3 !== 0,
    delay: `${0.62 + ((i * 13) % 20) / 100}s`,
  };
});

/** The lid lifts, stars fly out and a check mark rises from the box. */
function OpeningGift() {
  return (
    <div aria-hidden className="relative mx-auto h-44 w-44 sm:h-52 sm:w-52">
      {BURST.map((b, i) => (
        <svg
          key={i}
          viewBox="0 0 24 24"
          fill={b.color}
          className="burst absolute left-[calc(50%-10px)] top-[45%] h-5 w-5"
          style={{ "--x": b.x, "--y": b.y, "--r": b.r, animation: `burst 1.7s cubic-bezier(.15,.7,.3,1) ${b.delay} both` } as React.CSSProperties}
        >
          {b.star ? (
            <path d="m12 1.8 2.6 6.6 7.1.5-5.5 4.5 1.8 6.9-6-3.8-6 3.8 1.8-6.9L2.3 8.9l7.1-.5Z" />
          ) : (
            <rect x="8" y="3" width="8" height="18" rx="2" />
          )}
        </svg>
      ))}
      <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full overflow-visible">
        <g className="gift-check">
          <circle cx="100" cy="74" r="38" fill="#FFFDF8" />
          <circle cx="100" cy="74" r="32" fill="#1F6B47" />
          <path d="m85 75 11 11 20-23" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" pathLength={1} className="check-draw" />
        </g>
        <path d="M42 104h116v68a8 8 0 0 1-8 8H50a8 8 0 0 1-8-8Z" fill="#A5121F" />
        <path d="M42 104h116v12H42Z" fill="#700A15" opacity=".55" />
        <path d="M88 104h24v76H88Z" fill="#DDAA48" />
        <g className="gift-lid">
          <rect x="34" y="84" width="132" height="24" rx="6" fill="#C42B36" />
          <path d="M88 84h24v24H88Z" fill="#F4D895" />
          <path d="M100 84c-8-26-46-30-42-10 2 10 24 11 42 10Zm0 0c8-26 46-30 42-10-2 10-24 11-42 10Z" fill="none" stroke="#DDAA48" strokeWidth="8" strokeLinejoin="round" />
        </g>
      </svg>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-6">
      <dt className="shrink-0 text-charcoal/75">{label}</dt>
      <dd className="min-w-0 break-words text-right font-medium">{value}</dd>
    </div>
  );
}

function Step({ icon: Icon, title, children }: { icon: typeof Clock; title: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-4">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-forest text-champagne-light">
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <div>
        <p className="font-semibold">{title}</p>
        <p className="text-charcoal/80">{children}</p>
      </div>
    </li>
  );
}
