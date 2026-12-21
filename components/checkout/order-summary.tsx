"use client";

import type { CartItem } from "@/lib/types";
import { ProductImage } from "@/components/product/product-image";
import { formatETB } from "@/lib/money";

export function OrderSummary({
  items,
  subtotal,
  wrapFee,
  total,
  compact = false,
}: {
  items: CartItem[];
  subtotal: number;
  wrapFee: number;
  total: number;
  compact?: boolean;
}) {
  return (
    <div>
      <ul className="divide-y hairline">
        {items.map((item) => (
          <li key={item.product.id} className="flex items-center gap-3 py-3">
            {!compact && (
              <ProductImage
                product={item.product}
                thumb
                className="h-14 w-12 shrink-0 rounded-md"
              />
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-charcoal">
                {item.product.name}
              </p>
              <p className="text-xs text-charcoal/50">
                Qty {item.quantity} · {formatETB(item.product.price)}
              </p>
            </div>
            <span className="shrink-0 text-sm font-medium tabular-nums text-forest-deep">
              {formatETB(item.product.price * item.quantity)}
            </span>
          </li>
        ))}
      </ul>

      <dl className="space-y-2 border-t hairline pt-4 text-sm">
        <div className="flex justify-between">
          <dt className="text-charcoal/60">Subtotal</dt>
          <dd className="tabular-nums">{formatETB(subtotal)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-charcoal/60">Gift wrapping</dt>
          <dd className="tabular-nums">
            {wrapFee > 0 ? formatETB(wrapFee) : "Free"}
          </dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-charcoal/60">Delivery (within school)</dt>
          <dd className="tabular-nums">Free</dd>
        </div>
        <div className="flex items-baseline justify-between border-t hairline pt-3">
          <dt className="font-serif text-lg font-light text-forest-deep">
            Total
          </dt>
          <dd className="font-serif text-xl font-medium tabular-nums text-forest-deep">
            {formatETB(total)}
          </dd>
        </div>
      </dl>
    </div>
  );
}
