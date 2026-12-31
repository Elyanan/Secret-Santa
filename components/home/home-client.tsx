"use client";

import { useCallback, useRef, useState } from "react";
import type { Product } from "@/lib/types";
import { Catalog } from "./catalog";
import { SurpriseButton } from "./surprise-button";
import { QuickView } from "@/components/product/quick-view";
import { useCart } from "@/components/cart/cart-context";
import { pickSurprise } from "@/lib/surprise";

/** Owns the shared details dialog and the Surprise Me flow for the shop. */
export function HomeClient({ products, categories }: { products: Product[]; categories: string[] }) {
  const { isOpen: cartOpen } = useCart();
  const [active, setActive] = useState<Product | null>(null);
  const [open, setOpen] = useState(false);
  const [round, setRound] = useState(0); // 0 = opened normally
  const seen = useRef<string[]>([]);

  const show = useCallback((product: Product) => {
    setActive(product);
    setRound(0);
    setOpen(true);
  }, []);

  const surprise = useCallback(() => {
    const result = pickSurprise(products, seen.current);
    if (!result) return;
    seen.current = result.seen;
    setActive(result.pick);
    setRound((r) => r + 1);
    setOpen(true);
  }, [products]);

  const related = active
    ? products.filter((p) => p.category === active.category && p.id !== active.id)
    : [];

  return (
    <>
      <Catalog products={products} categories={categories} onQuickView={show} />
      {products.length > 0 && <SurpriseButton onClick={surprise} hidden={open || cartOpen} />}
      <QuickView
        product={active}
        related={related}
        open={open}
        surpriseRound={round}
        onClose={() => setOpen(false)}
        onSelectRelated={show}
        onSurpriseAgain={round > 0 ? surprise : undefined}
      />
    </>
  );
}
