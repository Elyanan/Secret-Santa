"use client";

import { Gift, Shuffle } from "lucide-react";
import type { Product } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { ProductImage } from "@/components/product/product-image";
import { formatETB } from "@/lib/money";

export function Hero({
  featured,
  onSurprise,
}: {
  featured: Product[];
  onSurprise: () => void;
}) {
  const scrollToGifts = () => {
    document
      .getElementById("gifts")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <section className="relative overflow-hidden">
      {/* soft seasonal backdrop — subtle, not decorative-heavy */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,rgba(197,164,109,0.12),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(23,61,45,0.07),transparent_50%)]"
      />
      <div className="site-container grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-[1.05fr_0.95fr] lg:py-20">
        <div className="max-w-xl">
          <p className="eyebrow mb-5">Yeneta Academy · Christmas 2026</p>
          <h1 className="font-serif text-4xl font-light leading-[1.08] tracking-tightish text-forest-deep sm:text-5xl lg:text-6xl">
            The perfect gift.
            <br />
            <span className="text-cranberry">A greater purpose.</span>
          </h1>
          <p className="mt-6 max-w-md text-base leading-relaxed text-charcoal/65 sm:text-lg">
            Find something special for your Secret Santa and help make Christmas
            brighter for someone in need.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button size="lg" onClick={scrollToGifts}>
              <Gift className="h-4 w-4" aria-hidden />
              Shop Gifts
            </Button>
            <Button size="lg" variant="outline" onClick={onSurprise}>
              <Shuffle className="h-4 w-4" aria-hidden />
              Surprise Me
            </Button>
          </div>
          <p className="mt-6 text-sm text-charcoal/50">
            All profits support the Humanitarian Club&apos;s fundraising.
          </p>
        </div>

        {/* Editorial product arrangement (placeholder imagery) */}
        {featured.length >= 3 && (
          <div className="relative mx-auto hidden w-full max-w-md sm:block">
            <div className="grid grid-cols-2 gap-4">
              <HeroTile product={featured[0]} className="mt-8" />
              <HeroTile product={featured[1]} />
              <HeroTile product={featured[2]} className="col-span-2" wide />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function HeroTile({
  product,
  className,
  wide = false,
}: {
  product: Product;
  className?: string;
  wide?: boolean;
}) {
  return (
    <div
      className={`overflow-hidden rounded-xl border border-charcoal/8 bg-white/40 shadow-soft ${className ?? ""}`}
    >
      <ProductImage
        product={product}
        className={wide ? "aspect-[2/1] w-full" : "aspect-square w-full"}
      />
      <div className="flex items-center justify-between px-3.5 py-2.5">
        <span className="truncate text-xs font-medium text-charcoal">
          {product.name}
        </span>
        <span className="shrink-0 text-xs tabular-nums text-forest-deep">
          {formatETB(product.price, { withDecimals: false })}
        </span>
      </div>
    </div>
  );
}
