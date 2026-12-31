"use client";

import { memo, useRef } from "react";
import { Plus } from "lucide-react";
import type { Product } from "@/lib/types";
import { ProductPhotos } from "./product-photos";
import { useCart } from "@/components/cart/cart-context";
import { formatETB } from "@/lib/money";
import { flyToCart } from "@/lib/fly-to-cart";

export const ProductCard = memo(function ProductCard({
  product,
  onQuickView,
  priority = false,
}: {
  product: Product;
  onQuickView: (product: Product) => void;
  priority?: boolean;
}) {
  const { addItem } = useCart();
  const card = useRef<HTMLElement>(null);

  return (
    <article
      ref={card}
      className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-champagne/30 bg-white shadow-soft transition duration-300 ease-settle hover:-translate-y-1 hover:shadow-lift"
    >
      <ProductPhotos
        product={product}
        onOpen={() => onQuickView(product)}
        priority={priority}
        className="aspect-[4/5] w-full"
        imageClassName="transition-transform duration-500 ease-settle group-hover:scale-[1.06]"
      />
      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <p className="text-sm text-champagne-dark">{product.category}</p>
        <h3 className="mt-0.5 font-semibold leading-snug text-charcoal">
          {/* The whole card opens the details; the add button sits above it. */}
          <button
            type="button"
            onClick={() => onQuickView(product)}
            className="text-left after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:rounded-2xl focus-visible:after:outline focus-visible:after:outline-[3px] focus-visible:after:-outline-offset-2 focus-visible:after:outline-champagne-dark"
          >
            {product.name}
          </button>
        </h3>
        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <span className="font-bold tabular-nums text-forest-deep">
            {formatETB(product.price, { withDecimals: product.price % 100 !== 0 })}
          </span>
          <button
            type="button"
            onClick={() => {
              addItem(product);
              flyToCart(card.current);
            }}
            aria-label={`Add ${product.name} to cart`}
            className="relative z-10 flex h-11 w-11 shrink-0 items-center justify-center gap-1 rounded-full bg-cranberry text-sm font-semibold text-white shadow-[inset_0_-3px_0_rgba(0,0,0,0.22)] transition duration-200 ease-settle hover:bg-cranberry-light active:scale-90 sm:w-auto sm:px-4"
          >
            <Plus className="h-5 w-5 sm:h-4 sm:w-4" aria-hidden />
            <span className="hidden sm:inline">Add</span>
          </button>
        </div>
      </div>
    </article>
  );
});
