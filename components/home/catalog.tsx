"use client";

import { useMemo, useState } from "react";
import { PackageSearch, Search, SlidersHorizontal, X } from "lucide-react";
import type { Product, ProductCategory } from "@/lib/types";
import { PRODUCT_CATEGORIES } from "@/lib/types";
import { ProductCard } from "@/components/product/product-card";
import { Select } from "@/components/ui/field";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type SortKey = "featured" | "price-asc" | "price-desc" | "name";

export function Catalog({
  products,
  onQuickView,
}: {
  products: Product[];
  onQuickView: (product: Product) => void;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<ProductCategory | "All">("All");
  const [sort, setSort] = useState<SortKey>("featured");

  // Only show categories that actually have products.
  const availableCategories = useMemo(() => {
    const present = new Set(products.map((p) => p.category));
    return PRODUCT_CATEGORIES.filter((c) => present.has(c));
  }, [products]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = products.filter((p) => {
      const matchesCategory = category === "All" || p.category === category;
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

  const isFiltered = query !== "" || category !== "All" || sort !== "featured";

  const clearFilters = () => {
    setQuery("");
    setCategory("All");
    setSort("featured");
  };

  return (
    <section id="gifts" className="scroll-mt-24">
      <div className="site-container">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow mb-3">The Collection</p>
            <h2 className="serif-display text-3xl text-forest-deep sm:text-4xl">
              Find their gift
            </h2>
          </div>
          <p className="text-sm text-charcoal/55">
            {filtered.length} {filtered.length === 1 ? "gift" : "gifts"}
            {category !== "All" && ` in ${category}`}
          </p>
        </div>

        {/* Controls */}
        <div className="mt-8 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal/40"
                aria-hidden
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search gifts…"
                aria-label="Search gifts"
                className="w-full rounded-full border border-charcoal/15 bg-white/70 py-2.5 pl-10 pr-4 text-sm text-charcoal placeholder:text-charcoal/40 focus:border-forest focus:bg-white focus:outline-none focus:ring-2 focus:ring-champagne/40"
              />
            </div>
            <div className="flex items-center gap-2">
              <SlidersHorizontal
                className="h-4 w-4 text-charcoal/40"
                aria-hidden
              />
              <Select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortKey)}
                aria-label="Sort gifts"
                className="w-full min-w-[180px] rounded-full py-2.5 sm:w-auto"
              >
                <option value="featured">Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="name">Name: A–Z</option>
              </Select>
            </div>
          </div>

          {/* Category chips */}
          <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
            <CategoryChip
              active={category === "All"}
              onClick={() => setCategory("All")}
            >
              All
            </CategoryChip>
            {availableCategories.map((c) => (
              <CategoryChip
                key={c}
                active={category === c}
                onClick={() => setCategory(c)}
              >
                {c}
              </CategoryChip>
            ))}
            {isFiltered && (
              <button
                onClick={clearFilters}
                className="ml-1 inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium text-cranberry transition-colors hover:bg-cranberry/10"
              >
                <X className="h-3.5 w-3.5" aria-hidden /> Clear
              </button>
            )}
          </div>
        </div>

        {/* Grid */}
        <div className="mt-10">
          {filtered.length === 0 ? (
            <EmptyState
              icon={PackageSearch}
              title="No gifts match your search"
              description="Try a different keyword or category — there's something for everyone."
              action={
                <Button variant="outline" onClick={clearFilters}>
                  Clear filters
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:grid-cols-4">
              {filtered.map((product, i) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onQuickView={onQuickView}
                  priority={i < 4}
                />
              ))}
            </div>
          )}
        </div>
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
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "shrink-0 whitespace-nowrap rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
        active
          ? "border-forest bg-forest text-ivory"
          : "border-charcoal/15 bg-white/50 text-charcoal/70 hover:border-forest/40 hover:text-forest",
      )}
    >
      {children}
    </button>
  );
}
