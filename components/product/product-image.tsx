"use client";

import { useState } from "react";
import { Gift } from "lucide-react";
import type { Product } from "@/lib/types";
import { sampleImage } from "@/lib/sample-images";
import { cn } from "@/lib/utils";
import { CATEGORY_ICONS } from "./category-icon";

/**
 * A product's picture: the uploaded photograph if there is one, otherwise the
 * labelled sample render, otherwise a festive category placeholder.
 */
export function ProductImage({
  product,
  className,
  imageClassName,
  priority = false,
  thumb = false,
  sizes = "(min-width: 1024px) 280px, (min-width: 640px) 33vw, 50vw",
}: {
  product: Product;
  className?: string;
  imageClassName?: string;
  priority?: boolean;
  /** Small thumbnail: no label, icon-only placeholder. */
  thumb?: boolean;
  sizes?: string;
}) {
  const [failed, setFailed] = useState<string | null>(null);
  const Icon = CATEGORY_ICONS[product.category] ?? Gift;
  const photo = product.image && failed !== product.image ? product.image : null;
  const sample = photo ? null : sampleImage(product.slug);
  const showSample = sample && failed !== sample.src;
  const fit = cn("absolute inset-0 h-full w-full object-cover", imageClassName);
  const hint = thumb ? "96px" : sizes;

  return (
    <div className={cn("relative overflow-hidden bg-ivory-warm", className)}>
      {photo ? (
        // Resized to 1000 px and compressed when it was uploaded.
        <img
          src={photo}
          alt={thumb ? "" : product.name}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          onError={() => setFailed(photo)}
          className={fit}
        />
      ) : showSample ? (
        <>
          {/* Pre-sized static files, so no image service is involved. */}
          <img
            src={sample.src}
            srcSet={sample.srcSet}
            sizes={hint}
            alt={thumb ? "" : `Sample picture of ${product.name}`}
            width={640}
            height={800}
            loading={priority ? "eager" : "lazy"}
            decoding="async"
            onError={() => setFailed(sample.src)}
            className={fit}
          />
          {!thumb && (
            <span className="pointer-events-none absolute bottom-2 left-2 rounded-full bg-white/90 px-2 py-0.5 text-xs font-medium text-charcoal/80">
              Sample
            </span>
          )}
        </>
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-forest text-champagne-light">
          {!thumb && (
            <>
              <span aria-hidden className="absolute inset-y-0 left-1/2 w-8 -translate-x-1/2 bg-cranberry" />
              <span aria-hidden className="absolute inset-x-0 top-1/2 h-8 -translate-y-1/2 bg-cranberry" />
            </>
          )}
          <span className={cn("relative flex items-center justify-center rounded-full bg-forest-deep", thumb ? "h-3/5 w-3/5" : "h-24 w-24")}>
            <Icon className={thumb ? "h-1/2 w-1/2" : "h-10 w-10"} strokeWidth={1.4} aria-hidden />
          </span>
        </div>
      )}
    </div>
  );
}
