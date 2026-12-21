"use client";

import { Eye, Plus } from "lucide-react";
import type { Product } from "@/lib/types";
import { ProductImage } from "./product-image";
import { useCart } from "@/components/cart/cart-context";
import { formatETB } from "@/lib/money";

export function ProductCard({
  product,
  onQuickView,
  priority = false,
}: {
  product: Product;
  onQuickView: (product: Product) => void;
  priority?: boolean;
}) {
  const { addItem } = useCart();

  return (
    <article className="group flex flex-col">
      <div className="relative">
        <button
          type="button"
          onClick={() => onQuickView(product)}
          aria-label={`Quick view ${product.name}`}
          className="block w-full overflow-hidden rounded-xl border border-charcoal/8"
        >
          <ProductImage
            product={product}
            priority={priority}
            className="aspect-[4/5] w-full transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        </button>

        {/* Quick-view affordance */}
        <span className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-center pb-3 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
          <span className="pointer-events-none inline-flex items-center gap-1.5 rounded-full bg-ivory/95 px-3 py-1.5 text-xs font-medium text-forest shadow-soft">
            <Eye className="h-3.5 w-3.5" aria-hidden />
            Quick view
          </span>
        </span>
      </div>

      <div className="mt-3.5 flex flex-1 flex-col">
        <p className="text-[0.7rem] uppercase tracking-wideish text-champagne-dark">
          {product.category}
        </p>
        <h3 className="mt-1">
          <button
            type="button"
            onClick={() => onQuickView(product)}
            className="text-left text-[0.95rem] font-medium leading-snug text-charcoal transition-colors hover:text-forest"
          >
            {product.name}
          </button>
        </h3>
        <div className="mt-auto flex items-center justify-between pt-3">
          <span className="text-sm font-semibold tabular-nums text-forest-deep">
            {formatETB(product.price)}
          </span>
          <button
            type="button"
            onClick={() => addItem(product)}
            aria-label={`Add ${product.name} to cart`}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-forest/25 text-forest transition-colors hover:bg-forest hover:text-ivory"
          >
            <Plus className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </div>
    </article>
  );
}
