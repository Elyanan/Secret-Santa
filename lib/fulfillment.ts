/**
 * Fulfillment lifecycle rules — mirrored exactly by the admin_set_fulfillment
 * RPC in the database (migration 0010), which is the authority.
 *
 * Payment-driven states (Pending Payment Verification, Payment Rejected) are
 * set only by approving/rejecting a payment, never chosen manually. Every
 * "gift" state requires a confirmed payment, so unpaid orders can never be
 * marked ready or delivered.
 */
import type { FulfillmentStatus, Order } from "@/lib/types";

export const FULFILLMENT_TRANSITIONS: Record<FulfillmentStatus, FulfillmentStatus[]> = {
  "Pending Payment Verification": ["Cancelled"],
  "Payment Rejected": ["Cancelled"],
  "Payment Confirmed": ["Preparing Gift", "Ready for Delivery", "Cancelled"],
  "Preparing Gift": ["Payment Confirmed", "Ready for Delivery", "Cancelled"],
  "Ready for Delivery": ["Preparing Gift", "Delivered", "Cancelled"],
  Delivered: ["Ready for Delivery"],
  Cancelled: [],
};

const REQUIRES_PAYMENT: FulfillmentStatus[] = [
  "Payment Confirmed",
  "Preparing Gift",
  "Ready for Delivery",
  "Delivered",
];

export function canTransition(
  order: Pick<Order, "fulfillmentStatus" | "paymentStatus">,
  to: FulfillmentStatus,
): boolean {
  if (to === order.fulfillmentStatus) return false;
  if (!FULFILLMENT_TRANSITIONS[order.fulfillmentStatus].includes(to)) return false;
  if (REQUIRES_PAYMENT.includes(to) && order.paymentStatus !== "Confirmed") return false;
  return true;
}

/** Statuses the admin can move this order to (current status first). */
export function allowedStatuses(
  order: Pick<Order, "fulfillmentStatus" | "paymentStatus">,
): FulfillmentStatus[] {
  return [
    order.fulfillmentStatus,
    ...FULFILLMENT_TRANSITIONS[order.fulfillmentStatus].filter((s) =>
      canTransition(order, s),
    ),
  ];
}

/** Whether a payment decision can still be made on this order. */
export function canReviewPayment(order: Pick<Order, "fulfillmentStatus">): boolean {
  return order.fulfillmentStatus !== "Delivered" && order.fulfillmentStatus !== "Cancelled";
}
