"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ShoppingBag, Trash2, X } from "lucide-react";
import { useCart } from "./cart-context";
import { ProductImage } from "@/components/product/product-image";
import { QuantityStepper } from "@/components/ui/quantity-stepper";
import { Button, ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { formatETB } from "@/lib/money";

export function CartDrawer() {
  const {
    items,
    isOpen,
    closeCart,
    subtotal,
    count,
    updateQuantity,
    removeItem,
  } = useCart();
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!isOpen) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeCart();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = original;
      document.removeEventListener("keydown", onKey);
    };
  }, [isOpen, closeCart]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50">
          <motion.div
            className="absolute inset-0 bg-charcoal/50 backdrop-blur-[2px]"
            onClick={closeCart}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.2 }}
            aria-hidden
          />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Shopping cart"
            className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-ivory shadow-lift"
            initial={reduce ? { opacity: 0 } : { x: "100%" }}
            animate={reduce ? { opacity: 1 } : { x: 0 }}
            exit={reduce ? { opacity: 0 } : { x: "100%" }}
            transition={{ duration: reduce ? 0 : 0.3, ease: "easeOut" }}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b hairline px-5 py-4">
              <h2 className="flex items-center gap-2 font-serif text-xl font-light text-forest-deep">
                Your Cart
                {count > 0 && (
                  <span className="text-sm text-charcoal/50">({count})</span>
                )}
              </h2>
              <button
                onClick={closeCart}
                aria-label="Close cart"
                className="flex h-9 w-9 items-center justify-center rounded-full text-charcoal transition-colors hover:bg-charcoal/10"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>

            {/* Items */}
            {items.length === 0 ? (
              <div className="flex flex-1 items-center justify-center p-6">
                <EmptyState
                  icon={ShoppingBag}
                  title="Your cart is empty"
                  description="Browse the gifts and add something special for your Secret Santa."
                  action={
                    <Button variant="outline" onClick={closeCart}>
                      Continue shopping
                    </Button>
                  }
                />
              </div>
            ) : (
              <>
                <ul className="flex-1 divide-y hairline overflow-y-auto px-5">
                  {items.map((item) => (
                    <li key={item.product.id} className="flex gap-4 py-4">
                      <ProductImage
                        product={item.product}
                        className="h-24 w-20 shrink-0 rounded-lg"
                      />
                      <div className="flex min-w-0 flex-1 flex-col">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-charcoal">
                              {item.product.name}
                            </p>
                            <p className="text-xs text-charcoal/50">
                              {item.product.category}
                            </p>
                          </div>
                          <button
                            onClick={() => removeItem(item.product.id)}
                            aria-label={`Remove ${item.product.name}`}
                            className="shrink-0 text-charcoal/40 transition-colors hover:text-cranberry"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden />
                          </button>
                        </div>
                        <div className="mt-auto flex items-center justify-between pt-2">
                          <QuantityStepper
                            size="sm"
                            value={item.quantity}
                            onChange={(q) => updateQuantity(item.product.id, q)}
                            ariaLabel={`Quantity for ${item.product.name}`}
                          />
                          <span className="text-sm font-medium tabular-nums text-forest-deep">
                            {formatETB(item.product.price * item.quantity)}
                          </span>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>

                {/* Footer */}
                <div className="border-t hairline bg-white/40 px-5 py-5">
                  <div className="mb-1 flex items-center justify-between text-sm text-charcoal/60">
                    <span>Subtotal</span>
                    <span className="tabular-nums">{formatETB(subtotal)}</span>
                  </div>
                  <p className="mb-4 text-xs text-charcoal/45">
                    Gifts are hand-delivered within the school — no shipping fees.
                  </p>
                  <ButtonLink
                    href="/checkout"
                    onClick={closeCart}
                    fullWidth
                    size="lg"
                  >
                    Proceed to Checkout
                  </ButtonLink>
                </div>
              </>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
