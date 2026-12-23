"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AlertCircle, Trash2, X } from "lucide-react";
import { useCart } from "./cart-context";
import { GiftWrapOption } from "./gift-wrap-option";
import { ProductImage } from "@/components/product/product-image";
import { QuantityStepper } from "@/components/ui/quantity-stepper";
import { Button, ButtonLink } from "@/components/ui/button";
import { useFocusTrap, useMounted, useScrollLock } from "@/lib/hooks";
import { formatETB } from "@/lib/money";
import type { Product } from "@/lib/types";

interface ShopState {
  products: Product[];
  wrap: { enabled: boolean; fee: number };
}

export function CartDrawer() {
  const cart = useCart();
  const { items, isOpen, closeCart, subtotal, count, giftWrap, setGiftWrap, syncWithShop } = cart;
  const { mounted, state } = useMounted(isOpen, 300);
  const panel = useRef<HTMLElement>(null);
  const [wrap, setWrap] = useState<ShopState["wrap"] | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  useScrollLock(isOpen);
  useFocusTrap(isOpen, panel, closeCart);

  // Each time the cart opens, check it against what is really for sale.
  useEffect(() => {
    if (!isOpen) return;
    setNotice(null);
    const abort = new AbortController();
    fetch("/api/catalog", { signal: abort.signal })
      .then((r) => (r.ok ? (r.json() as Promise<ShopState>) : Promise.reject(new Error("catalog"))))
      .then((shop) => {
        setWrap(shop.wrap);
        setNotice(syncWithShop(shop.products));
      })
      .catch(() => undefined); // Offline: checkout and the server check again.
    return () => abort.abort();
  }, [isOpen, syncWithShop]);

  if (!mounted || typeof document === "undefined") return null;

  const wrapFee = giftWrap && wrap?.enabled ? wrap.fee : 0;

  return createPortal(
    <div data-state={state} className="fixed inset-0 z-50 overflow-hidden">
      <div className="overlay absolute inset-0 bg-forest-deep/70" onClick={closeCart} aria-hidden />
      <aside
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
        tabIndex={-1}
        className="panel panel-side absolute right-0 top-0 flex h-[100dvh] w-full max-w-md flex-col bg-ivory shadow-lift outline-none"
      >
        <div aria-hidden className="candy-stripe h-1.5 shrink-0" />
        <div className="flex items-center justify-between px-5 py-3">
          <h2 className="font-serif text-2xl text-forest-deep">
            Your cart{" "}
            {count > 0 && <span className="font-sans text-base text-charcoal/75">({count})</span>}
          </h2>
          <button
            onClick={closeCart}
            aria-label="Close cart"
            className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full transition hover:bg-charcoal/8 active:scale-95"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>

        {notice && (
          <p role="status" className="mx-5 mb-2 flex gap-2 rounded-xl bg-champagne/20 p-3 text-sm text-charcoal">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-champagne-dark" aria-hidden />
            {notice}
          </p>
        )}

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-8 pb-16 text-center">
            <img src="/images/scenes/wrap-box-320.webp" alt="" width={320} height={320} className="bob h-40 w-40" />
            <p className="mt-4 font-serif text-2xl text-forest-deep">Nothing in here yet</p>
            <p className="mt-2 text-charcoal/75">Somebody is hoping for a surprise. Go and find it.</p>
            <Button variant="festive" className="mt-6" onClick={closeCart}>
              Browse the gifts
            </Button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto overscroll-contain px-5 pb-4">
              <ul className="divide-y divide-champagne/30">
                {items.map(({ product, quantity }) => (
                  <li key={product.id} className="flex gap-4 py-4">
                    <ProductImage product={product} thumb className="h-24 w-20 shrink-0 rounded-xl" />
                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex items-start justify-between gap-1">
                        <div className="min-w-0">
                          <p className="font-semibold leading-snug">{product.name}</p>
                          <p className="text-sm text-charcoal/75">{formatETB(product.price)} each</p>
                        </div>
                        <button
                          onClick={() => cart.removeItem(product.id)}
                          aria-label={`Remove ${product.name}`}
                          className="-mr-3 -mt-2.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-charcoal/70 transition hover:bg-cranberry/10 hover:text-cranberry active:scale-90"
                        >
                          <Trash2 className="h-[1.1rem] w-[1.1rem]" aria-hidden />
                        </button>
                      </div>
                      <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                        <QuantityStepper
                          size="sm"
                          value={quantity}
                          onChange={(q) => cart.updateQuantity(product.id, q)}
                          ariaLabel={`Quantity for ${product.name}`}
                        />
                        <span className="font-semibold tabular-nums text-forest-deep">
                          {formatETB(product.price * quantity)}
                        </span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
              {wrap?.enabled && (
                <div className="mt-2 animate-fade-in">
                  <GiftWrapOption compact fee={wrap.fee} checked={giftWrap} onChange={setGiftWrap} />
                </div>
              )}
            </div>

            <div className="border-t border-champagne/40 bg-white px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
              <dl className="space-y-1 text-[0.95rem]">
                <div className="flex justify-between text-charcoal/75">
                  <dt>Gifts</dt>
                  <dd className="tabular-nums">{formatETB(subtotal)}</dd>
                </div>
                {wrapFee > 0 && (
                  <div className="flex animate-fade-in justify-between text-charcoal/75">
                    <dt>Gift wrapping</dt>
                    <dd className="tabular-nums">{formatETB(wrapFee)}</dd>
                  </div>
                )}
                <div className="flex items-baseline justify-between pt-1 text-lg font-bold text-forest-deep">
                  <dt>Total</dt>
                  <dd className="tabular-nums" data-testid="cart-total">
                    {formatETB(subtotal + wrapFee)}
                  </dd>
                </div>
              </dl>
              <ButtonLink href="/checkout" onClick={closeCart} fullWidth size="lg" variant="festive" className="mt-4">
                Go to checkout
              </ButtonLink>
              <p className="mt-2 text-center text-sm text-charcoal/75">Hand-delivered at school. No shipping fees.</p>
            </div>
          </>
        )}
      </aside>
    </div>,
    document.body,
  );
}
