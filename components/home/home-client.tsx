"use client";

import { useCallback, useRef, useState } from "react";
import type { Product } from "@/lib/types";
import { Hero } from "./hero";
import { Catalog } from "./catalog";
import { QuickView } from "@/components/product/quick-view";

/**
 * Client orchestrator for the storefront: owns the shared quick-view modal
 * and the Surprise Me logic so both the hero and the product grid can open
 * the same product experience.
 */
export function HomeClient({ products }: { products: Product[] }) {
  const [active, setActive] = useState<Product | null>(null);
  const [open, setOpen] = useState(false);
  const [surpriseMode, setSurpriseMode] = useState(false);
  const lastSurpriseId = useRef<string | null>(null);

  const openQuickView = useCallback((product: Product) => {
    setActive(product);
    setSurpriseMode(false);
    setOpen(true);
  }, []);

  const surprise = useCallback(() => {
    // The server only returns published + available products; filter again
    // defensively so Surprise Me can never pick something unorderable.
    const eligible = products.filter((p) => p.available && p.published);
    if (eligible.length === 0) return;
    // Avoid immediately repeating the same product when alternatives exist.
    const pool =
      eligible.length > 1
        ? eligible.filter((p) => p.id !== lastSurpriseId.current)
        : eligible;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    lastSurpriseId.current = pick.id;
    setActive(pick);
    setSurpriseMode(true);
    setOpen(true);
  }, [products]);

  const related = active
    ? products.filter(
        (p) => p.category === active.category && p.id !== active.id,
      )
    : [];

  return (
    <>
      <Hero featured={products.slice(0, 3)} onSurprise={surprise} />
      <div className="py-6" />
      <Catalog products={products} onQuickView={openQuickView} />
      <QuickView
        product={active}
        related={related}
        open={open}
        onClose={() => setOpen(false)}
        onSelectRelated={(p) => {
          setActive(p);
          setSurpriseMode(false);
        }}
        onSurpriseAgain={surpriseMode ? surprise : undefined}
      />
    </>
  );
}
