"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ShoppingBag, WandSparkles } from "lucide-react";
import type { Product } from "@/lib/types";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { QuantityStepper } from "@/components/ui/quantity-stepper";
import { ProductImage } from "./product-image";
import { ProductPhotos } from "./product-photos";
import { SurpriseReveal } from "./surprise-reveal";
import { useCart } from "@/components/cart/cart-context";
import { flyToCart } from "@/lib/fly-to-cart";
import { formatETB } from "@/lib/money";

export function QuickView({
  product,
  related,
  open,
  surpriseRound = 0,
  onClose,
  onSelectRelated,
  onSurpriseAgain,
}: {
  product: Product | null;
  related: Product[];
  open: boolean;
  /** Changes with every surprise, to replay the short reveal. */
  surpriseRound?: number;
  onClose: () => void;
  onSelectRelated: (product: Product) => void;
  /** When provided, shows "Surprise me again" (Surprise Me flow). */
  onSurpriseAgain?: () => void;
}) {
  const { addItem, openCart } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const picture = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);

  // Start fresh whenever a different product is shown.
  useEffect(() => {
    setQuantity(1);
    setAdded(false);
  }, [product?.id, open]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  if (!product) return null;

  const handleAdd = () => {
    addItem(product, quantity);
    flyToCart(picture.current);
    setAdded(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setAdded(false), 1600);
  };

  return (
    <Dialog open={open} onClose={onClose} label={product.name} size="xl">
      <div className="grid md:grid-cols-2">
        <div ref={picture} className="relative">
          <ProductPhotos
            key={product.id}
            product={product}
            priority
            sizes="(min-width: 768px) 448px, 100vw"
            className="aspect-[5/4] w-full animate-fade-in md:aspect-auto md:h-full md:min-h-[480px]"
          />
          {onSurpriseAgain && <SurpriseReveal key={surpriseRound} />}
        </div>

        <div className="flex flex-col p-5 sm:p-8 md:pt-14">
          {onSurpriseAgain && (
            <p className="mb-2 flex items-center gap-2 font-semibold text-cranberry">
              <WandSparkles className="h-4 w-4" aria-hidden /> Santa picked this one for you
            </p>
          )}
          <p className="text-champagne-dark">{product.category}</p>
          <h2 className="mt-1 font-serif text-3xl leading-tight text-forest-deep sm:text-4xl">{product.name}</h2>
          <p className="mt-3 text-2xl font-bold tabular-nums text-charcoal">{formatETB(product.price)}</p>
          <p className="mt-4 leading-relaxed text-charcoal/80">{product.description}</p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <QuantityStepper value={quantity} onChange={setQuantity} />
            <Button variant="festive" onClick={handleAdd} className="min-w-[10.5rem] flex-1">
              {added ? (
                <>
                  <Check className="pop h-4 w-4" aria-hidden /> Added
                </>
              ) : (
                <>
                  <ShoppingBag className="h-4 w-4" aria-hidden /> Add to cart
                </>
              )}
            </Button>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-5">
            <button
              type="button"
              onClick={() => {
                onClose();
                openCart();
              }}
              className="min-h-11 font-semibold text-forest underline-offset-4 hover:underline"
            >
              View cart
            </button>
            {onSurpriseAgain && (
              <button
                type="button"
                onClick={onSurpriseAgain}
                className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-cranberry underline-offset-4 hover:underline"
              >
                <WandSparkles className="h-4 w-4" aria-hidden /> Surprise me again
              </button>
            )}
          </div>

          {related.length > 0 && (
            <div className="mt-6 border-t border-champagne/40 pt-5">
              <h3 className="font-semibold">You might also like</h3>
              <div className="mt-3 grid grid-cols-3 gap-3">
                {related.slice(0, 3).map((rel) => (
                  <button
                    key={rel.id}
                    type="button"
                    onClick={() => onSelectRelated(rel)}
                    className="group text-left"
                    aria-label={`View ${rel.name}, ${formatETB(rel.price)}`}
                  >
                    <ProductImage
                      product={rel}
                      thumb
                      className="aspect-square w-full rounded-xl"
                      imageClassName="transition-transform duration-300 group-hover:scale-105"
                    />
                    <span className="mt-1.5 line-clamp-2 block text-sm font-medium leading-snug">{rel.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </Dialog>
  );
}
