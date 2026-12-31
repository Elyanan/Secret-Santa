"use client";

import { useMemo, useState } from "react";
import { PackageSearch, Search, X } from "lucide-react";
import type { Product } from "@/lib/types";
import { ProductCard } from "@/components/product/product-card";
import { Select } from "@/components/ui/field";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { FestivePaper } from "@/components/festive/decor";
import { Reveal } from "@/components/festive/motion";
import { sampleImage } from "@/lib/sample-images";
import { cn } from "@/lib/utils";

type SortKey = "featured" | "price-asc" | "price-desc" | "name";

export function Catalog({
  products,
  categories,
  onQuickView,
}: {
  products: Product[];
  /** Category names in display order. */
  categories: string[];
  onQuickView: (product: Product) => void;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [sort, setSort] = useState<SortKey>("featured");

  // Only show categories that actually have products.
  const availableCategories = useMemo(() => {
    const present = new Set(products.map((p) => p.category));
    return [...new Set([...categories, ...present])].filter((c) => present.has(c));
  }, [products, categories]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = products.filter((p) => {
      const matchesCategory = category === null || p.category === category;
      const matchesQuery =
        q === "" ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });

    list = [...list].sort((a, b) => {
      switch (sort) {
        case "price-asc":
          return a.price - b.price;
        case "price-desc":
          return b.price - a.price;
        case "name":
          return a.name.localeCompare(b.name);
        default:
          return 0;
      }
    });
    return list;
  }, [products, query, category, sort]);

  const isFiltered = query !== "" || category !== null || sort !== "featured";

  const clearFilters = () => {
    setQuery("");
    setCategory(null);
    setSort("featured");
  };

  return (
    <section id="gifts" aria-labelledby="gifts-title" className="relative scroll-mt-16 pb-20 pt-10 sm:scroll-mt-20 sm:pt-14">
      <FestivePaper />
      <div className="site-container relative">
        <Reveal className="mx-auto max-w-2xl text-center">
          <h2 id="gifts-title" className="serif-display text-4xl leading-tight text-cranberry sm:text-5xl">
            Find their gift
          </h2>
          <p className="mt-3 text-balance text-lg text-charcoal/80">
            Something small and thoughtful for the name you drew. Can’t decide? Tap Surprise Me.
          </p>
        </Reveal>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-charcoal/60" aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search gifts"
              aria-label="Search gifts"
              className="min-h-12 w-full rounded-full border border-charcoal/25 bg-white py-2.5 pl-12 pr-4 text-base placeholder:text-charcoal/60 focus:border-forest focus:outline-none focus:ring-2 focus:ring-champagne/60"
            />
          </div>
          <Select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            aria-label="Sort gifts"
            className="min-h-12 rounded-full pl-5 sm:w-56"
          >
            <option value="featured">Featured</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
            <option value="name">Name: A to Z</option>
          </Select>
        </div>

        <div
          role="group"
          aria-label="Gift categories"
          className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-wrap sm:justify-center sm:px-0 lg:gap-1.5"
        >
          <CategoryChip active={category === null} onClick={() => setCategory(null)}>
            All gifts
          </CategoryChip>
          {availableCategories.map((c) => (
            <CategoryChip key={c} active={category === c} onClick={() => setCategory(c)}>
              {c}
            </CategoryChip>
          ))}
        </div>

        <div className="mt-6 flex min-h-11 items-center justify-between gap-4 text-charcoal/80">
          <p aria-live="polite">
            {filtered.length} {filtered.length === 1 ? "gift" : "gifts"}
            {category !== null && ` in ${category}`}
          </p>
          {isFiltered && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex min-h-11 items-center gap-1 font-semibold text-cranberry underline-offset-4 hover:underline"
            >
              <X className="h-4 w-4" aria-hidden /> Clear filters
            </button>
          )}
        </div>

        {filtered.length === 0 ? (
          <div className="mt-2">
            <EmptyState
              icon={PackageSearch}
              title={products.length === 0 ? "The shelves are being stocked" : "No gifts match your search"}
              description={
                products.length === 0
                  ? "New gifts will appear here soon. Please check back shortly."
                  : "Try a different word or category."
              }
              action={
                products.length > 0 ? (
                  <Button variant="outline" onClick={clearFilters}>
                    Show all gifts
                  </Button>
                ) : undefined
              }
            />
          </div>
        ) : (
          <ul className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
            {filtered.map((product, i) => (
              <Reveal as="li" key={product.id} delay={(i % 4) * 70}>
                <ProductCard product={product} onQuickView={onQuickView} priority={i < 2} />
              </Reveal>
            ))}
          </ul>
        )}
        {products.some((p) => !p.image && sampleImage(p.slug)) && (
          <p className="mt-8 text-center text-sm text-charcoal/75">
            Pictures marked &ldquo;Sample&rdquo; are illustrations. The actual gift may look different.
          </p>
        )}
      </div>
    </section>
  );
}

function CategoryChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "min-h-11 shrink-0 whitespace-nowrap rounded-full border px-3.5 font-medium transition duration-200 active:scale-95",
        active
          ? "border-forest bg-forest text-white"
          : "border-champagne/60 bg-white text-charcoal hover:border-forest hover:text-forest",
      )}
    >
      {children}
    </button>
  );
}
