"use client";

import { useState } from "react";
import { Check, Info } from "lucide-react";
import { useCart, type CartToast } from "./cart-context";
import { ProductImage } from "@/components/product/product-image";
import { useMounted } from "@/lib/hooks";
import { cn } from "@/lib/utils";

/** Drops down beside the cart icon, where the gift has just landed. */
export function AddToCartToast() {
  const { toast, openCart } = useCart();
  // Keep the last message on screen while it slides away.
  const [shown, setShown] = useState<CartToast | null>(null);
  if (toast && toast !== shown) setShown(toast);
  const { mounted, state } = useMounted(!!toast);

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-[5.25rem] z-[60] mx-auto flex max-w-site justify-center px-4 sm:top-24 sm:justify-end sm:px-8"
    >
      {mounted && shown && (
        <div
          data-state={state}
          className="panel panel-drop pointer-events-auto flex items-center gap-3 rounded-full border border-champagne/50 bg-white py-2 pl-2 pr-3 shadow-lift"
        >
          {shown.product && <ProductImage product={shown.product} thumb className="h-10 w-10 shrink-0 rounded-full" />}
          <span key={shown.id} className="flex items-center gap-1.5 text-sm font-semibold text-charcoal">
            <span
              className={cn(
                "pop flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white",
                shown.tone === "added" ? "bg-forest-light" : "bg-champagne-dark",
              )}
            >
              {shown.tone === "added" ? <Check className="h-3.5 w-3.5" aria-hidden /> : <Info className="h-3.5 w-3.5" aria-hidden />}
            </span>
            {shown.message}
          </span>
          <button
            type="button"
            onClick={openCart}
            className="-my-1 min-h-11 shrink-0 px-2 text-sm font-semibold text-cranberry underline-offset-4 hover:underline"
          >
            View cart
          </button>
        </div>
      )}
    </div>
  );
}
