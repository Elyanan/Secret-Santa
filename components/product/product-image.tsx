"use client";

import { useState } from "react";
import type { Product } from "@/lib/types";
import { cn } from "@/lib/utils";
import { CATEGORY_ICONS } from "./category-icon";

/**
 * Renders a product's photograph when a real `image` URL is present,
 * otherwise an elegant, consistent category placeholder. Swapping in real
 * photos later requires no changes to any calling component.
 */
export function ProductImage({
  product,
  className,
  priority = false,
  thumb = false,
}: {
  product: Product;
  className?: string;
  priority?: boolean;
  /** Icon-only placeholder, for small thumbnails where text would crowd. */
  thumb?: boolean;
}) {
  const [errored, setErrored] = useState(false);
  const Icon = CATEGORY_ICONS[product.category];
  const showPhoto = product.image && !errored;

  return (
    <div
      className={cn(
        "relative overflow-hidden bg-ivory-warm",
        className,
      )}
    >
      {showPhoto ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={product.image}
          alt={product.name}
          loading={priority ? "eager" : "lazy"}
          onError={() => setErrored(true)}
          className="h-full w-full object-cover"
        />
      ) : thumb ? (
        <div className="absolute inset-0 flex items-center justify-center">
          <Icon
            className="h-2/5 w-2/5 max-h-7 max-w-7 text-forest/35"
            strokeWidth={1.25}
            aria-hidden
          />
        </div>
      ) : (
        <Placeholder name={product.name} Icon={Icon} category={product.category} />
      )}
    </div>
  );
}

function Placeholder({
  name,
  Icon,
  category,
}: {
  name: string;
  Icon: (typeof CATEGORY_ICONS)[keyof typeof CATEGORY_ICONS];
  category: string;
}) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center">
      {/* Subtle framing lines for an editorial, intentional feel */}
      <div className="pointer-events-none absolute inset-4 rounded-sm border border-champagne/25" />
      <span
        className="pointer-events-none absolute right-4 top-3 font-serif text-[0.7rem] tracking-widest2 text-forest/30"
        aria-hidden
      >
        SS
      </span>
      <Icon
        className="h-[22%] w-[22%] max-h-[4.5rem] max-w-[4.5rem] text-forest/35"
        strokeWidth={1}
        aria-hidden
      />
      <span className="mt-4 max-w-[80%] px-2 text-center font-serif text-sm font-light leading-snug text-forest/70">
        {name}
      </span>
      <span className="mt-1 text-[0.62rem] uppercase tracking-widest2 text-champagne-dark/70">
        {category}
      </span>
    </div>
  );
}
