/**
 * Reconcile a persisted cart against the current live catalogue.
 *
 * Carts live in localStorage, so prices or availability may have changed
 * since an item was added. Before checkout we refresh every line from the
 * authoritative catalogue: changed prices are updated (and reported), and
 * products that are no longer published/available are removed.
 */
import type { CartItem, Product } from "@/lib/types";

export interface ReconcileResult {
  items: CartItem[];
  removed: string[];
  repriced: string[];
  changed: boolean;
}

export function reconcileCart(items: CartItem[], live: Product[]): ReconcileResult {
  const byId = new Map(live.map((p) => [p.id, p]));
  const removed: string[] = [];
  const repriced: string[] = [];
  const next: CartItem[] = [];

  for (const item of items) {
    const current = byId.get(item.product.id);
    if (!current || !current.available || !current.published) {
      removed.push(item.product.name);
      continue;
    }
    if (current.price !== item.product.price) repriced.push(current.name);
    next.push({ product: current, quantity: item.quantity });
  }

  const changed =
    removed.length > 0 ||
    repriced.length > 0 ||
    next.some((n, i) => n.product !== items[i]?.product);

  return { items: next, removed, repriced, changed };
}
