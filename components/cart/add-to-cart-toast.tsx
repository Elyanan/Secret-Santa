"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check } from "lucide-react";
import { useCart } from "./cart-context";
import { ProductImage } from "@/components/product/product-image";

export function AddToCartToast() {
  const { lastAdded, openCart } = useCart();
  const reduce = useReducedMotion();

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-5 z-40 flex justify-center px-4"
      aria-live="polite"
    >
      <AnimatePresence>
        {lastAdded && (
          <motion.div
            key={lastAdded.id}
            className="pointer-events-auto flex items-center gap-3 rounded-full border border-charcoal/10 bg-ivory/95 py-2 pl-2 pr-4 shadow-lift backdrop-blur"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 16 }}
            transition={{ duration: reduce ? 0 : 0.25 }}
          >
            <ProductImage
              product={lastAdded}
              thumb
              className="h-10 w-10 rounded-full"
            />
            <span className="flex items-center gap-1.5 text-sm text-charcoal">
              <Check className="h-4 w-4 text-forest" aria-hidden />
              <span className="font-medium">Added to cart</span>
            </span>
            <button
              onClick={openCart}
              className="ml-1 text-sm font-medium text-forest underline-offset-4 hover:underline"
            >
              View cart
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
