/**
 * Internal financial calculations (administrator only).
 *
 * Only orders whose payment has been CONFIRMED by the administrator count as
 * revenue. Cancelled orders are excluded even if they were paid (they are
 * reported separately as refunds/cancellations to settle). Revenue is never
 * equated with profit: profit = confirmed revenue − product costs − wrapping
 * costs, and is flagged incomplete whenever a sold item has no cost on file.
 */
import type { Order, Product } from "@/lib/types";

export interface FinanceSummary {
  /** Confirmed, non-cancelled revenue (minor units). */
  revenue: number;
  /** Portion of revenue that came from wrapping fees. */
  wrapRevenue: number;
  /** Known product cost of confirmed sales. */
  productCost: number;
  /** Wrapping cost (per wrapped order × configured unit cost). */
  wrapCost: number;
  /** revenue − productCost − wrapCost. */
  profit: number;
  confirmedOrders: number;
  /** Units sold whose product has no recorded cost. */
  unitsMissingCost: number;
  /** Names of products sold without a recorded cost. */
  productsMissingCost: string[];
  /** True when profit cannot be fully calculated. */
  incomplete: boolean;
  /** Paid orders later cancelled — money that may need refunding. */
  cancelledPaidOrders: number;
  cancelledPaidAmount: number;
  /** Revenue awaiting verification (NOT counted). */
  pendingAmount: number;
}

export function computeFinance(
  orders: Order[],
  products: Product[],
  wrapUnitCost = 0,
): FinanceSummary {
  const costById = new Map(products.map((p) => [p.id, p.cost]));
  const nameById = new Map(products.map((p) => [p.id, p.name]));

  let revenue = 0;
  let wrapRevenue = 0;
  let productCost = 0;
  let wrapCost = 0;
  let confirmedOrders = 0;
  let unitsMissingCost = 0;
  const missing = new Set<string>();
  let cancelledPaidOrders = 0;
  let cancelledPaidAmount = 0;
  let pendingAmount = 0;

  for (const o of orders) {
    if (o.paymentStatus === "Pending") {
      pendingAmount += o.total;
      continue;
    }
    if (o.paymentStatus !== "Confirmed") continue;

    if (o.fulfillmentStatus === "Cancelled") {
      cancelledPaidOrders += 1;
      cancelledPaidAmount += o.total;
      continue;
    }

    confirmedOrders += 1;
    revenue += o.total;
    wrapRevenue += o.wrapFee;
    if (o.customization.giftWrap) wrapCost += wrapUnitCost;

    for (const item of o.items) {
      const cost = item.productId ? costById.get(item.productId) : undefined;
      if (cost == null) {
        unitsMissingCost += item.quantity;
        missing.add(nameById.get(item.productId) ?? item.name);
      } else {
        productCost += cost * item.quantity;
      }
    }
  }

  return {
    revenue,
    wrapRevenue,
    productCost,
    wrapCost,
    profit: revenue - productCost - wrapCost,
    confirmedOrders,
    unitsMissingCost,
    productsMissingCost: [...missing].sort(),
    incomplete: unitsMissingCost > 0,
    cancelledPaidOrders,
    cancelledPaidAmount,
    pendingAmount,
  };
}
