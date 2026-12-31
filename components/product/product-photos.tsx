"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Product } from "@/lib/types";
import { prefersReducedMotion } from "@/lib/hooks";
import { cn } from "@/lib/utils";
import { ProductImage } from "./product-image";

const ARROW =
  "absolute top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-charcoal shadow-soft transition duration-200 hover:bg-white active:scale-90";

/**
 * A product's photos. With more than one they scroll sideways: swipe on a
 * phone, trackpad or arrows on a computer. Otherwise it is a plain picture.
 */
export function ProductPhotos({
  product,
  onOpen,
  className,
  imageClassName,
  priority = false,
  sizes,
}: {
  product: Product;
  /** On a card: a tap opens the details, and arrows appear only on hover. */
  onOpen?: () => void;
  className?: string;
  imageClassName?: string;
  priority?: boolean;
  sizes?: string;
}) {
  const track = useRef<HTMLDivElement>(null);
  const settle = useRef<number | undefined>(undefined);
  /** Where the track is heading, so quick arrow clicks add up. */
  const target = useRef(0);
  const [current, setCurrent] = useState(0);
  const [failed, setFailed] = useState<string[]>([]);
  useEffect(() => () => window.clearTimeout(settle.current), []);

  const photos = (product.images ?? []).filter((p) => p.url && !failed.includes(p.url));
  const count = photos.length;

  if (count < 2) {
    return (
      <ProductImage
        product={count === 1 ? { ...product, image: photos[0].url } : product}
        className={className}
        imageClassName={imageClassName}
        priority={priority}
        sizes={sizes}
      />
    );
  }

  const shown = Math.min(current, count - 1);

  const onScroll = () => {
    const el = track.current;
    if (!el || !el.clientWidth) return;
    const at = Math.round(el.scrollLeft / el.clientWidth);
    setCurrent(at);
    window.clearTimeout(settle.current);
    settle.current = window.setTimeout(() => (target.current = at), 120);
  };

  const go = (by: number) => {
    const el = track.current;
    if (!el) return;
    target.current = (target.current + by + count) % count;
    el.scrollTo({
      left: target.current * el.clientWidth,
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  };

  const arrow = cn(
    ARROW,
    onOpen &&
      "opacity-0 focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:hidden",
  );

  return (
    <div
      role="group"
      aria-label={`${count} photos of ${product.name}`}
      // Above the card's own click area, so a swipe reaches the photos.
      className={cn("relative overflow-hidden bg-ivory-warm", onOpen && "z-10", className)}
    >
      <div
        ref={track}
        data-photo-track
        tabIndex={-1}
        onScroll={onScroll}
        // Mouse and touch shortcut; the product name is the keyboard's button.
        onClick={onOpen}
        className={cn(
          "no-scrollbar absolute inset-0 flex snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain outline-none",
          onOpen && "cursor-pointer",
        )}
      >
        {photos.map((photo, i) => (
          <div
            key={photo.url}
            data-current={i === shown || undefined}
            className="relative h-full w-full shrink-0 snap-start snap-always overflow-hidden"
          >
            <img
              src={photo.url}
              alt={`${product.name}, photo ${i + 1} of ${count}`}
              loading={priority && i === 0 ? "eager" : "lazy"}
              decoding="async"
              draggable={false}
              onError={() => setFailed((prev) => [...prev, photo.url])}
              className={cn("absolute inset-0 h-full w-full object-cover", imageClassName)}
            />
          </div>
        ))}
      </div>

      <button type="button" onClick={() => go(-1)} aria-label={`Previous photo of ${product.name}`} className={cn(arrow, "left-2")}>
        <ChevronLeft className="h-5 w-5" aria-hidden />
      </button>
      <button type="button" onClick={() => go(1)} aria-label={`Next photo of ${product.name}`} className={cn(arrow, "right-2")}>
        <ChevronRight className="h-5 w-5" aria-hidden />
      </button>

      <div
        aria-hidden
        className="pointer-events-none absolute bottom-2 left-1/2 z-20 flex -translate-x-1/2 gap-1.5 rounded-full bg-charcoal/55 px-2 py-1.5"
      >
        {photos.map((photo, i) => (
          <span
            key={photo.url}
            className={cn(
              "h-1.5 rounded-full transition-all duration-200",
              i === shown ? "w-4 bg-white" : "w-1.5 bg-white/60",
            )}
          />
        ))}
      </div>
    </div>
  );
}
