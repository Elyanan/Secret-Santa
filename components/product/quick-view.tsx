"use client";

import { useEffect, useState } from "react";
import { Check, ShoppingBag, Shuffle } from "lucide-react";
import type { Product } from "@/lib/types";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { QuantityStepper } from "@/components/ui/quantity-stepper";
import { ProductImage } from "./product-image";
import { useCart } from "@/components/cart/cart-context";
import { formatETB } from "@/lib/money";

export function QuickView({
  product,
  related,
  open,
  onClose,
  onSelectRelated,
  onSurpriseAgain,
}: {
  product: Product | null;
  related: Product[];
  open: boolean;
  onClose: () => void;
  onSelectRelated: (product: Product) => void;
  /** When provided, shows a "Surprise me again" action (Surprise Me flow). */
  onSurpriseAgain?: () => void;
}) {
  const { addItem, openCart } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  // Reset quantity whenever a different product is shown.
  useEffect(() => {
    setQuantity(1);
    setAdded(false);
  }, [product?.id]);

  if (!product) return null;

  const handleAdd = () => {
    addItem(product, quantity);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1600);
  };

  return (
    <Dialog open={open} onClose={onClose} label={product.name} size="xl">
      <div className="grid md:grid-cols-2">
        {/* Image */}
        <div className="bg-ivory-warm">
          <ProductImage
            product={product}
            priority
            className="aspect-square w-full md:aspect-auto md:h-full md:min-h-[460px]"
          />
        </div>

        {/* Details */}
        <div className="flex flex-col p-6 sm:p-8">
          <Badge tone="champagne" className="w-fit">
            {product.category}
          </Badge>
          <h2 className="mt-4 font-serif text-2xl font-light leading-tight text-forest-deep sm:text-3xl">
            {product.name}
          </h2>
          <p className="mt-3 text-xl font-semibold tabular-nums text-charcoal">
            {formatETB(product.price)}
          </p>
          <p className="mt-5 text-sm leading-relaxed text-charcoal/65">
            {product.description}
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <QuantityStepper value={quantity} onChange={setQuantity} />
            <Button onClick={handleAdd} className="min-w-[160px]">
              {added ? (
                <>
                  <Check className="h-4 w-4" aria-hidden /> Added
                </>
              ) : (
                <>
                  <ShoppingBag className="h-4 w-4" aria-hidden /> Add to Cart
                </>
              )}
            </Button>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
            <button
              onClick={() => {
                onClose();
                openCart();
              }}
              className="text-sm text-forest underline-offset-4 hover:underline"
            >
              View cart
            </button>
            {onSurpriseAgain && (
              <button
                onClick={onSurpriseAgain}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-cranberry underline-offset-4 hover:underline"
              >
                <Shuffle className="h-3.5 w-3.5" aria-hidden />
                Surprise me again
              </button>
            )}
          </div>

          {/* Related gifts */}
          {related.length > 0 && (
            <div className="mt-8 border-t hairline pt-6">
              <p className="eyebrow mb-4">Related gifts</p>
              <div className="grid grid-cols-3 gap-3">
                {related.slice(0, 3).map((rel) => (
                  <button
                    key={rel.id}
                    onClick={() => onSelectRelated(rel)}
                    className="group text-left"
                    aria-label={`View ${rel.name}`}
                  >
                    <ProductImage
                      product={rel}
                      className="aspect-square w-full rounded-lg border border-charcoal/8 transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <p className="mt-2 truncate text-xs font-medium text-charcoal">
                      {rel.name}
                    </p>
                    <p className="text-xs tabular-nums text-charcoal/55">
                      {formatETB(rel.price)}
                    </p>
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
