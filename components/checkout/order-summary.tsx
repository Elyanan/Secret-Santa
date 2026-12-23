import type { CartItem } from "@/lib/types";
import { ProductImage } from "@/components/product/product-image";
import { formatETB } from "@/lib/money";

export function OrderSummary({
  items,
  subtotal,
  wrapFee,
  wrapped,
  total,
}: {
  items: CartItem[];
  subtotal: number;
  wrapFee: number;
  wrapped: boolean;
  total: number;
}) {
  return (
    <div>
      <ul className="divide-y divide-champagne/30">
        {items.map(({ product, quantity }) => (
          <li key={product.id} className="flex items-center gap-3 py-3">
            <ProductImage product={product} thumb className="h-16 w-14 shrink-0 rounded-lg" />
            <div className="min-w-0 flex-1">
              <p className="font-medium leading-snug">{product.name}</p>
              <p className="text-sm text-charcoal/75">
                {quantity} × {formatETB(product.price)}
              </p>
            </div>
            <span className="shrink-0 font-medium tabular-nums">{formatETB(product.price * quantity)}</span>
          </li>
        ))}
      </ul>

      <dl className="space-y-2 border-t border-champagne/40 pt-4">
        <Line label="Gifts" value={formatETB(subtotal)} />
        {wrapped && <Line label="Christmas gift wrapping" value={wrapFee > 0 ? formatETB(wrapFee) : "Free"} />}
        <Line label="Delivery within school" value="Free" />
        <div className="flex items-baseline justify-between border-t border-champagne/40 pt-3 text-forest-deep">
          <dt className="font-serif text-xl">Total</dt>
          <dd className="text-2xl font-bold tabular-nums" data-testid="order-total">
            {formatETB(total)}
          </dd>
        </div>
      </dl>
    </div>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex animate-fade-in justify-between gap-4 text-charcoal/80">
      <dt>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}
